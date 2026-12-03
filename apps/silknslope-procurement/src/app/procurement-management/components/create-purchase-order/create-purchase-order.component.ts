import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  CategoryMasterItem,
  ProcessMasterItem,
  ProcurementRequest,
  ProcurementStatusMasterItem,
  PurchaseOrderDetails,
  UpdateProcurementOrderPayload
} from '../../models/purchase-order.model';
import { ProductMasterService } from '../../services/product-master.service';

@Component({
  selector: 'procurement-create-purchase-order',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './create-purchase-order.component.html',
  styleUrl: './create-purchase-order.component.scss'
})
export class CreatePurchaseOrderComponent implements OnChanges {
  private readonly formBuilder = inject(FormBuilder);
  @Input() supplierList: string[] = [];
  @Input() supplierLoadError: string | null = null;
  @Input() productCodeMasterList: string[] = [];
  @Input() productCodeLoadError: string | null = null;
  @Input() statusList: string[] = [];
  @Input() statusLoadError: string | null = null;
  @Input() requestToEdit: ProcurementRequest | null = null;
  @Input() updateError: string | null = null;
  processOptions: ProcessMasterItem[] = [];
  categoryOptions: CategoryMasterItem[] = [];
  procurementStatusOptions: ProcurementStatusMasterItem[] = [];
  productDetailsLoadError: string | null = null;
  @Output() readonly purchaseOrderCreated = new EventEmitter<PurchaseOrderDetails>();
  @Output() readonly purchaseOrderUpdated = new EventEmitter<{
    orderId: string;
    payload: UpdateProcurementOrderPayload;
  }>();
  editingOrderId: string | null = null;

  readonly purchaseOrderForm = this.formBuilder.nonNullable.group({
    supplier: ['', [Validators.required, Validators.maxLength(100)]],
    process: ['', Validators.required],
    productName: ['', Validators.required],
    productHsn: ['', Validators.required],
    invoiceNo: [''],
    productCode: ['', Validators.required],
    productCategory: ['', Validators.required],
    productWeight: [0, [Validators.required, Validators.min(1)]],
    quantity: [1, [Validators.required, Validators.min(1)]],
    batchNumber: ['', [Validators.required, Validators.pattern('^[A-Za-z0-9-]+$')]],
    batchEntryDate: [this.getCurrentDateTime(), Validators.required],
    status: ['', Validators.required],
    price: [0, [Validators.required, Validators.min(0.01)]],
    deliveryMiscCharge: [0, [Validators.required, Validators.min(0)]],
    totalTax: [0, [Validators.required, Validators.min(0)]],
    miscCharge: [0, [Validators.required, Validators.min(0)]]
  });

  constructor(
    private readonly productMasterService: ProductMasterService
  ) {
    this.purchaseOrderForm.controls.productName.disable();
    this.purchaseOrderForm.controls.productCategory.disable();
    this.purchaseOrderForm.controls.process.disable();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['requestToEdit']) {
      return;
    }

    if (this.requestToEdit) {
      this.loadRequestForUpdate(this.requestToEdit);
    } else if (this.editingOrderId) {
      this.resetForCreate();
    }
  }

  private loadRequestForUpdate(request: ProcurementRequest): void {
    this.editingOrderId = request.orderId;
    this.productDetailsLoadError = null;
    this.processOptions = [{ code: request.processCode, name: request.processName }];
    this.categoryOptions = [{ code: request.categoryCode, name: request.categoryName }];
    this.purchaseOrderForm.controls.supplier.disable();
    this.purchaseOrderForm.controls.productCode.disable();
    this.purchaseOrderForm.controls.productHsn.disable();
    this.purchaseOrderForm.controls.productWeight.disable();
    this.purchaseOrderForm.controls.batchNumber.setValidators([
      Validators.pattern('^[A-Za-z0-9-]+$')
    ]);
    this.purchaseOrderForm.controls.batchEntryDate.clearValidators();
    this.purchaseOrderForm.controls.batchNumber.updateValueAndValidity({ emitEvent: false });
    this.purchaseOrderForm.controls.batchEntryDate.updateValueAndValidity({ emitEvent: false });
    this.purchaseOrderForm.patchValue({
      supplier: request.supplierName,
      process: request.processCode,
      productName: '',
      productHsn: '',
      invoiceNo: request.invoiceNo,
      productCode: request.productCode,
      productCategory: request.categoryCode,
      productWeight: request.productWeight,
      quantity: request.productQty,
      batchNumber: request.batchNumber,
      batchEntryDate: request.batchEntryDate,
      status: request.status,
      price: request.price,
      deliveryMiscCharge: request.delivery,
      totalTax: request.tax,
      miscCharge: request.misc
    });

    this.productMasterService.getProductByCode(request.productCode).subscribe({
      next: (product) => {
        if (this.editingOrderId !== request.orderId) {
          return;
        }

        this.purchaseOrderForm.patchValue({
          productName: product.name,
          productHsn: product.productHsn
        });
      },
      error: (error: unknown) => {
        if (this.editingOrderId !== request.orderId) {
          return;
        }

        console.error(`Unable to load product details for "${request.productCode}".`, error);
        this.productDetailsLoadError = 'Unable to load the selected product details.';
      }
    });
  }

  private resetForCreate(): void {
    this.editingOrderId = null;
    this.productDetailsLoadError = null;
    this.processOptions = [];
    this.categoryOptions = [];
    this.procurementStatusOptions = [];
    this.purchaseOrderForm.controls.supplier.enable();
    this.purchaseOrderForm.controls.productCode.enable();
    this.purchaseOrderForm.controls.productHsn.enable();
    this.purchaseOrderForm.controls.productWeight.enable();
    this.purchaseOrderForm.controls.batchNumber.setValidators([
      Validators.required,
      Validators.pattern('^[A-Za-z0-9-]+$')
    ]);
    this.purchaseOrderForm.controls.batchEntryDate.setValidators(Validators.required);
    this.purchaseOrderForm.reset({
      supplier: '',
      process: '',
      productName: '',
      productHsn: '',
      invoiceNo: '',
      productCode: '',
      productCategory: '',
      productWeight: 0,
      quantity: 1,
      batchNumber: '',
      batchEntryDate: this.getCurrentDateTime(),
      status: '',
      price: 0,
      deliveryMiscCharge: 0,
      totalTax: 0,
      miscCharge: 0
    });
  }

  get totalProcurementCost(): number {
    const { price, quantity, deliveryMiscCharge, totalTax, miscCharge } = this.purchaseOrderForm.getRawValue();
    return Number(price) * Number(quantity) +
      Number(deliveryMiscCharge) +
      Number(totalTax) +
      Number(miscCharge);
  }

  selectProductCode(productCode: string): void {
    this.productDetailsLoadError = null;
    this.processOptions = [];
    this.categoryOptions = [];
    this.purchaseOrderForm.patchValue({
      process: '',
      productName: '',
      productHsn: '',
      productCategory: '',
      productWeight: 0
    });

    if (!productCode) {
      return;
    }

    this.productMasterService.getProductByCode(productCode).subscribe({
      next: (product) => {
        if (this.purchaseOrderForm.controls.productCode.value !== productCode) {
          return;
        }

        this.processOptions = [{ code: product.processCode, name: product.processName }];
        this.categoryOptions = [{ code: product.categoryCode, name: product.categoryName }];
        this.purchaseOrderForm.patchValue({
          process: product.processCode,
          productName: product.name,
          productHsn: product.productHsn,
          productCategory: product.categoryCode,
          productWeight: product.productWeight
        });
      },
      error: (error: unknown) => {
        if (this.purchaseOrderForm.controls.productCode.value !== productCode) {
          return;
        }

        console.error(`Unable to load product details for "${productCode}".`, error);
        this.productDetailsLoadError = 'Unable to load the selected product details.';
      }
    });
  }

  createPurchaseOrder(): void {
    if (this.purchaseOrderForm.invalid) {
      this.purchaseOrderForm.markAllAsTouched();
      return;
    }

    const value = this.purchaseOrderForm.getRawValue();
    if (this.editingOrderId) {
      this.purchaseOrderUpdated.emit({
        orderId: this.editingOrderId,
        payload: {
          invoiceNo: value.invoiceNo,
          status: value.status,
          Price: Number(value.price),
          Delivery: Number(value.deliveryMiscCharge),
          Tax: Number(value.totalTax),
          Misc: Number(value.miscCharge),
          batchNumber: value.batchNumber,
          batchEntryDate: value.batchEntryDate,
          productQty: Number(value.quantity)
        }
      });
      return;
    }

    const processName = this.processOptions.find((process) => process.code === value.process)?.name;
    const categoryName = this.categoryOptions.find((category) => category.code === value.productCategory)?.name;

    if (!processName || !categoryName) {
      this.productDetailsLoadError = 'Unable to load the selected product details.';
      return;
    }

    this.purchaseOrderCreated.emit({
      ...value,
      processName,
      categoryName,
      invoiceNo: value.invoiceNo,
      productWeight: Number(value.productWeight),
      quantity: Number(value.quantity),
      price: Number(value.price),
      deliveryMiscCharge: Number(value.deliveryMiscCharge),
      totalTax: Number(value.totalTax),
      miscCharge: Number(value.miscCharge),
      totalProcurementCost: this.totalProcurementCost
    });
    this.resetForCreate();
  }

  private getCurrentDateTime(): string {
    const now = new Date();
    const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    return localDate.toISOString().slice(0, 16);
  }
}
