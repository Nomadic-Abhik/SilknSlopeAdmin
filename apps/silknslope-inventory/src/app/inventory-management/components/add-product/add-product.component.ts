import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';

import { CurrentInventoryRecord, ProductMasterItem } from '../../inventory.models';
import { ActiveProcurementOrderService } from '../../services/active-procurement-order.service';
import { InventoryService } from '../../services/inventory.service';
import { ProductMasterService } from '../../services/product-master.service';

type ApiResult<T> =
  | { status: 'success'; value: T }
  | { status: 'error'; error: unknown };

function captureApiResult<T>(request: Observable<T>): Observable<ApiResult<T>> {
  return request.pipe(
    map((value): ApiResult<T> => ({ status: 'success', value })),
    catchError((error: unknown) => of<ApiResult<T>>({ status: 'error', error }))
  );
}

@Component({
  selector: 'app-add-product',
  templateUrl: './add-product.component.html',
  styleUrls: ['./add-product.component.scss'],
  standalone: false
})
export class AddProductComponent implements OnInit {
  @Output() inventoryAdded = new EventEmitter<void>();
  @Output() productCodeSelected = new EventEmitter<string>();
  productCodes: string[] = [];
  selectedProductCode = '';
  selectedProduct: ProductMasterItem | null = null;
  isLoadingProductCodes = true;
  isLoadingProductDetails = false;
  productCodeLoadError: string | null = null;
  productDetailsLoadError: string | null = null;
  newArrivalQuantity: number | null = null;
  currentlyProcessingQuantity = 0;
  processedQuantity: number | null = null;
  isLoadingNewArrival = false;
  isLoadingCurrentInventory = false;
  newArrivalLoadError: string | null = null;
  currentInventoryLoadError: string | null = null;
  mrp: number | null = null;
  batchNumber = '';
  isSaving = false;
  saveError: string | null = null;
  saveSuccess: string | null = null;
  inventoryRef: number | null = null;
  currentInventoryRecords: CurrentInventoryRecord[] = [];
  private productDetailsRequestId = 0;

  constructor(
    private readonly productMasterService: ProductMasterService,
    private readonly activeProcurementOrderService: ActiveProcurementOrderService,
    private readonly inventoryService: InventoryService
  ) {}

  ngOnInit(): void {
    this.productMasterService.getProductCodes().subscribe({
      next: (productCodes) => {
        this.productCodes = productCodes;
        this.isLoadingProductCodes = false;
      },
      error: (error: unknown) => {
        console.error('Unable to load inventory product codes.', error);
        this.productCodeLoadError = 'Unable to load product codes. Refresh the page to try again.';
        this.isLoadingProductCodes = false;
      }
    });
  }

  selectProductCode(productCode: string): void {
    this.selectedProductCode = productCode;
    this.productCodeSelected.emit(productCode);
    this.selectedProduct = null;
    this.productDetailsLoadError = null;
    this.newArrivalQuantity = null;
    this.currentlyProcessingQuantity = 0;
    this.processedQuantity = null;
    this.newArrivalLoadError = null;
    this.currentInventoryLoadError = null;
    this.inventoryRef = null;
    this.currentInventoryRecords = [];
    const requestId = ++this.productDetailsRequestId;

    if (!productCode) {
      this.isLoadingProductDetails = false;
      this.isLoadingNewArrival = false;
      this.isLoadingCurrentInventory = false;
      return;
    }

    this.isLoadingProductDetails = true;
    this.isLoadingNewArrival = true;
    this.isLoadingCurrentInventory = true;
    forkJoin({
      product: captureApiResult(this.productMasterService.getProductByCode(productCode)),
      orders: captureApiResult(this.activeProcurementOrderService.getActiveProcurementOrders()),
      activeInventory: captureApiResult(this.inventoryService.getInventoryList(productCode, 'active')),
      pastInventory: captureApiResult(this.inventoryService.getInventoryList(productCode, 'past'))
    }).subscribe(({ product, orders, activeInventory, pastInventory }) => {
      if (requestId !== this.productDetailsRequestId) {
        return;
      }

      if (product.status === 'success') {
        this.selectedProduct = product.value;
      } else {
        console.error(`Unable to load inventory product details for "${productCode}".`, product.error);
        this.productDetailsLoadError = 'Unable to load the selected product details.';
      }
      this.isLoadingProductDetails = false;

      if (orders.status === 'success') {
        const productOrders = orders.value.filter((order) => order.productCode === productCode);
        const deliveredOrders = productOrders.filter((order) =>
          order.status.toLowerCase() === 'delivered' &&
          (order.statusCode === null || order.statusCode === 4)
        );
        this.newArrivalQuantity = deliveredOrders
          .reduce((total, order) => total + order.productQty, 0);
        this.inventoryRef = deliveredOrders
          .map((order) => order.inventoryRef)
          .find((inventoryRef): inventoryRef is number => inventoryRef !== null) ?? null;
      } else {
        console.error(`Unable to load delivered procurement quantities for "${productCode}".`, orders.error);
        this.newArrivalLoadError = 'Unable to load the delivered order quantity.';
      }
      this.isLoadingNewArrival = false;

      this.isLoadingCurrentInventory = false;
      if (activeInventory.status === 'success' && pastInventory.status === 'success') {
        this.currentInventoryRecords = [...activeInventory.value, ...pastInventory.value];
        this.currentInventoryLoadError = null;
        this.updateProcessedQuantity();
      } else {
        if (activeInventory.status === 'error') {
          console.error(`Unable to load active inventory records for "${productCode}".`, activeInventory.error);
        }
        if (pastInventory.status === 'error') {
          console.error(`Unable to load past inventory records for "${productCode}".`, pastInventory.error);
        }
        this.processedQuantity = null;
        this.currentInventoryLoadError = 'Unable to load current inventory details.';
      }
    });
  }

  get remainingQuantity(): number | null {
    if (this.newArrivalQuantity === null || this.processedQuantity === null) {
      return null;
    }

    return this.newArrivalQuantity - this.currentlyProcessingQuantity - this.processedQuantity;
  }

  updateCurrentlyProcessingQuantity(event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    this.currentlyProcessingQuantity = input.value === '' ? 0 : Number(input.value);
  }

  updateMrp(event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    this.mrp = input.value === '' ? null : Number(input.value);
  }

  updateBatchNumber(event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    this.batchNumber = input.value;
    this.updateProcessedQuantity();
  }

  private updateProcessedQuantity(): void {
    this.processedQuantity = null;

    if (!this.selectedProductCode || this.inventoryRef === null ||
        this.isLoadingCurrentInventory || this.currentInventoryLoadError) {
      return;
    }

    this.processedQuantity = this.currentInventoryRecords
      .filter((item) =>
      item.productCode === this.selectedProductCode &&
      item.inventoryRef === this.inventoryRef
      )
      .reduce((total, item) => total + item.currentStock, 0);
  }

  addInventory(): void {
    if (this.isSaving) {
      return;
    }

    this.saveError = null;
    this.saveSuccess = null;

    if (!this.selectedProductCode) {
      this.saveError = 'Select a product code.';
      return;
    }
    if (this.mrp === null || !Number.isFinite(this.mrp) || this.mrp <= 0) {
      this.saveError = 'Enter a valid MRP.';
      return;
    }
    if (!this.batchNumber.trim()) {
      this.saveError = 'Enter a batch number.';
      return;
    }
    if (this.remainingQuantity === null) {
      this.saveError = 'Unable to calculate the remaining quantity.';
      return;
    }
    if (this.inventoryRef === null) {
      this.saveError = 'Unable to load the inventory reference.';
      return;
    }
    if (this.currentlyProcessingQuantity < 0 || this.remainingQuantity < 0) {
      this.saveError = 'Processing and processed quantities cannot exceed the new arrival quantity.';
      return;
    }

    this.isSaving = true;
    this.inventoryService.addInventory({
      productCode: this.selectedProductCode,
      inventoryRef: this.inventoryRef,
      mrp: this.mrp,
      batchNumber: this.batchNumber.trim(),
      currentlyProcessing: this.currentlyProcessingQuantity,
      remaining: this.remainingQuantity
    }).subscribe({
      next: () => {
        this.isSaving = false;
        this.saveSuccess = 'Inventory added successfully.';
        this.inventoryAdded.emit();
        this.resetForm();
      },
      error: (error: unknown) => {
        console.error('Unable to add inventory.', error);
        this.isSaving = false;
        this.saveError = 'Unable to add inventory. Try again.';
      }
    });
  }

  private resetForm(): void {
    this.selectedProductCode = '';
    this.selectedProduct = null;
    this.newArrivalQuantity = null;
    this.currentlyProcessingQuantity = 0;
    this.processedQuantity = null;
    this.currentInventoryRecords = [];
    this.currentInventoryLoadError = null;
    this.isLoadingCurrentInventory = false;
    this.mrp = null;
    this.batchNumber = '';
    this.inventoryRef = null;
    this.productDetailsRequestId++;
  }
}
