import { Component, OnInit, signal } from '@angular/core';
import { CreatePurchaseOrderComponent } from './components/create-purchase-order/create-purchase-order.component';
import { ReviewPurchaseOrderComponent } from './components/review-purchase-order/review-purchase-order.component';
import { ReviewPurchaseOrderHistoryComponent } from './components/review-purchase-order-history/review-purchase-order-history.component';
import {
  ProcurementOrdersPage,
  ProcurementRequest,
  PurchaseOrderDetails,
  UpdateProcurementOrderPayload
} from './models/purchase-order.model';
import { ProcurementPaginationChange } from './components/procurement-pagination/procurement-pagination.component';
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
  purchaseOrderCreateError: string | null = null;
  purchaseOrderCreatePending = false;
  purchaseOrderCreateSuccessVersion = 0;
  purchaseOrderUpdateError: string | null = null;
  activePageNumber = 1;
  activePageSize = 5;
  activeTotalCount = 0;
  pastPageNumber = 1;
  pastPageSize = 5;
  pastTotalCount = 0;

  private readonly activeApiRequests = signal<ProcurementRequest[]>([]);
  readonly requestToEdit = signal<ProcurementRequest | null>(null);
  readonly activeRequests = this.activeApiRequests.asReadonly();
  readonly pastRequests = signal<ProcurementRequest[]>([]);
  private activeLoadId = 0;
  private pastLoadId = 0;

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
    if (this.purchaseOrderCreatePending) {
      return;
    }

    this.purchaseOrderCreateError = null;
    this.purchaseOrderCreatePending = true;
    this.procurementOrderService.createProcurementOrder(details).subscribe({
      next: () => {
        this.purchaseOrderCreatePending = false;
        this.purchaseOrderCreateSuccessVersion += 1;
        this.activePageNumber = 1;
        this.loadProcurementRequests();
      },
      error: (error: unknown) => {
        console.error('Unable to create procurement order.', error);
        this.purchaseOrderCreatePending = false;
        this.purchaseOrderCreateError = 'Unable to create the purchase order.';
      }
    });
  }

  private loadProcurementRequests(): void {
    this.loadActiveProcurementRequests();
    this.loadPastProcurementRequests();
  }

  activePaginationChanged(change: ProcurementPaginationChange): void {
    this.activePageNumber = change.pageNumber;
    this.activePageSize = change.pageSize;
    this.loadActiveProcurementRequests();
  }

  pastPaginationChanged(change: ProcurementPaginationChange): void {
    this.pastPageNumber = change.pageNumber;
    this.pastPageSize = change.pageSize;
    this.loadPastProcurementRequests();
  }

  private loadActiveProcurementRequests(): void {
    this.activeProcurementRequestsLoadError = null;
    const loadId = ++this.activeLoadId;

    this.procurementOrderService.getProcurementOrders(
      'active',
      this.activePageNumber,
      this.activePageSize
    ).subscribe({
      next: (page) => {
        if (loadId !== this.activeLoadId) {
          return;
        }

        const lastPage = this.getLastPage(page, this.activePageSize);
        if (this.activePageNumber > lastPage) {
          this.activePageNumber = lastPage;
          this.loadActiveProcurementRequests();
          return;
        }

        this.setActivePage(page);
        this.activeProcurementRequestsLoadError = null;
      },
      error: (error: unknown) => {
        if (loadId !== this.activeLoadId) {
          return;
        }

        console.error('Unable to load active procurement requests.', error);
        this.activeProcurementRequestsLoadError = 'Unable to load active procurement requests.';
      }
    });
  }

  private loadPastProcurementRequests(): void {
    this.pastProcurementRequestsLoadError = null;
    const loadId = ++this.pastLoadId;

    this.procurementOrderService.getProcurementOrders(
      'past',
      this.pastPageNumber,
      this.pastPageSize
    ).subscribe({
      next: (page) => {
        if (loadId !== this.pastLoadId) {
          return;
        }

        const lastPage = this.getLastPage(page, this.pastPageSize);
        if (this.pastPageNumber > lastPage) {
          this.pastPageNumber = lastPage;
          this.loadPastProcurementRequests();
          return;
        }

        this.pastRequests.set(page.orders);
        this.pastTotalCount = page.totalCount;
        this.pastProcurementRequestsLoadError = null;
      },
      error: (error: unknown) => {
        if (loadId !== this.pastLoadId) {
          return;
        }

        console.error('Unable to load past procurement requests.', error);
        this.pastProcurementRequestsLoadError = 'Unable to load past procurement requests.';
      }
    });
  }

  private setActivePage(page: ProcurementOrdersPage): void {
    this.activeApiRequests.set(page.orders);
    this.activeTotalCount = page.totalCount;
  }

  private getLastPage(page: ProcurementOrdersPage, pageSize: number): number {
    return Math.max(1, Math.ceil(page.totalCount / pageSize));
  }
}
