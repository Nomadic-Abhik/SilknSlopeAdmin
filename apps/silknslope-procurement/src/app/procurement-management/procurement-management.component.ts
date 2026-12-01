import { Component, OnInit, signal } from '@angular/core';
import { CreatePurchaseOrderComponent } from './components/create-purchase-order/create-purchase-order.component';
import { ReviewPurchaseOrderComponent } from './components/review-purchase-order/review-purchase-order.component';
import { ReviewPurchaseOrderHistoryComponent } from './components/review-purchase-order-history/review-purchase-order-history.component';
import {
  PurchaseOrder,
  PurchaseOrderDetails
} from './models/purchase-order.model';
import { ProductMasterService } from './services/product-master.service';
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

  readonly purchaseOrders = signal<PurchaseOrder[]>([]);
  private orderSequence = 0;

  constructor(
    private readonly productMasterService: ProductMasterService,
    private readonly supplierMasterService: SupplierMasterService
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

    this.productMasterService.getProcurementStatuses().subscribe({
      next: (statuses) => {
        this.statusList = statuses;
        this.statusLoadError = null;
      },
      error: (error: unknown) => {
        console.error('Unable to load procurement statuses.', error);
        this.statusLoadError = 'Unable to load order statuses. Refresh the page to try again.';
      }
    });
  }

  createPurchaseOrder(details: PurchaseOrderDetails): void {
    this.orderSequence += 1;
    this.purchaseOrders.update((orders) => [
      {
        ...details,
        orderNumber: `PO-${Date.now().toString().slice(-8)}-${this.orderSequence}`,
        createdAt: new Date().toISOString()
      },
      ...orders
    ]);
  }
}
