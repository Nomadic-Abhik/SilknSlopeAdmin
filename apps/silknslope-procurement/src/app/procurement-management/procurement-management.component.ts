import { Component, OnInit, computed, signal } from '@angular/core';
import { CreatePurchaseOrderComponent } from './components/create-purchase-order/create-purchase-order.component';
import { ReviewPurchaseOrderComponent } from './components/review-purchase-order/review-purchase-order.component';
import { ReviewPurchaseOrderHistoryComponent } from './components/review-purchase-order-history/review-purchase-order-history.component';
import {
  ProcurementRequest,
  PurchaseOrderDetails,
  UpdateProcurementOrderPayload
} from './models/purchase-order.model';
import { ProductMasterService } from './services/product-master.service';
import { ProcurementOrderService } from './services/procurement-order.service';
import { SupplierMasterService } from './services/supplier-master.service';

@Component({
  selector: 'procurement-management',
  standalone: true,
  imports: [
    CreatePurchaseOrderComponent,
    ReviewPurchaseOrderComponent,
    ReviewPurchaseOrderHistoryComponent
  ],
  templateUrl: './procurement-management.component.html',
  styleUrl: './procurement-management.component.scss'
})
export class ProcurementManagementComponent implements OnInit {
  supplierList: string[] = [];
  supplierLoadError: string | null = null;
  productCodeMasterList: string[] = [];
  productCodeLoadError: string | null = null;
  statusList: string[] = [];
  statusLoadError: string | null = null;
  activeProcurementRequestsLoadError: string | null = null;
  pastProcurementRequestsLoadError: string | null = null;
  purchaseOrderUpdateError: string | null = null;

  private readonly activeApiRequests = signal<ProcurementRequest[]>([]);
  private readonly locallyCreatedRequests = signal<ProcurementRequest[]>([]);
  readonly requestToEdit = signal<ProcurementRequest | null>(null);
  readonly activeRequests = computed(() => [
    ...this.locallyCreatedRequests(),
    ...this.activeApiRequests()
  ]);
  readonly pastRequests = signal<ProcurementRequest[]>([]);
  private orderSequence = 0;

  constructor(
    private readonly productMasterService: ProductMasterService,
    private readonly supplierMasterService: SupplierMasterService,
    private readonly procurementOrderService: ProcurementOrderService
  ) {}

  ngOnInit(): void {
    this.supplierMasterService.getSuppliers().subscribe({
      next: (suppliers) => {
        this.supplierList = suppliers;
        this.supplierLoadError = null;
      },
      error: (error: unknown) => {
        console.error('Unable to load procurement suppliers.', error);
        this.supplierLoadError = 'Unable to load suppliers. Refresh the page to try again.';
      }
    });

    this.productMasterService.getAllProductCodesAndNames().subscribe({
      next: (productCodes) => {
        this.productCodeMasterList = productCodes;
        this.productCodeLoadError = null;
      },
      error: (error: unknown) => {
        console.error('Unable to load procurement product codes.', error);
        this.productCodeLoadError = 'Unable to load product codes. Refresh the page to try again.';
      }
    });

    this.procurementOrderService.getProcurementStatuses().subscribe({
      next: (statuses) => {
        this.statusList = statuses;
        this.statusLoadError = null;
      },
      error: (error: unknown) => {
        console.error('Unable to load procurement statuses.', error);
        this.statusLoadError = 'Unable to load order statuses. Refresh the page to try again.';
      }
    });

    this.loadProcurementRequests();
  }

  selectRequestForUpdate(request: ProcurementRequest): void {
    this.purchaseOrderUpdateError = null;
    this.requestToEdit.set(request);
  }

  updatePurchaseOrder(update: {
    orderId: string;
    payload: UpdateProcurementOrderPayload;
  }): void {
    this.purchaseOrderUpdateError = null;
    this.procurementOrderService.updateProcurementOrder(update.orderId, update.payload).subscribe({
      next: () => {
        this.requestToEdit.set(null);
        this.loadProcurementRequests();
      },
      error: (error: unknown) => {
        console.error(`Unable to update procurement request "${update.orderId}".`, error);
        this.purchaseOrderUpdateError = 'Unable to update the procurement request.';
      }
    });
  }

  createPurchaseOrder(details: PurchaseOrderDetails): void {
    this.orderSequence += 1;
    this.locallyCreatedRequests.update((orders) => [
      {
        orderId: `PO-${Date.now().toString().slice(-8)}-${this.orderSequence}`,
        persisted: false,
        supplierName: details.supplier,
        productCode: details.productCode,
        categoryCode: details.productCategory,
        categoryName: details.categoryName,
        processCode: details.process,
        processName: details.processName,
        productWeight: details.productWeight,
        productQty: details.quantity,
        batchNumber: details.batchNumber,
        batchEntryDate: details.batchEntryDate,
        invoiceNo: '',
        status: details.status,
        price: details.price,
        delivery: details.deliveryMiscCharge,
        tax: details.totalTax,
        misc: details.miscCharge,
        totalProcurementCost: details.totalProcurementCost
      },
      ...orders
    ]);
  }

  private loadProcurementRequests(): void {
    this.activeProcurementRequestsLoadError = null;
    this.pastProcurementRequestsLoadError = null;

    this.procurementOrderService.getProcurementOrders('active').subscribe({
      next: (orders) => {
        this.activeApiRequests.set(orders);
        this.activeProcurementRequestsLoadError = null;
      },
      error: (error: unknown) => {
        console.error('Unable to load active procurement requests.', error);
        this.activeProcurementRequestsLoadError = 'Unable to load active procurement requests.';
      }
    });

    this.procurementOrderService.getProcurementOrders('past').subscribe({
      next: (orders) => {
        this.pastRequests.set(orders);
        this.pastProcurementRequestsLoadError = null;
      },
      error: (error: unknown) => {
        console.error('Unable to load past procurement requests.', error);
        this.pastProcurementRequestsLoadError = 'Unable to load past procurement requests.';
      }
    });
  }
}
