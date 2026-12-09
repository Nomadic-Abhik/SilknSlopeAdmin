import { DecimalPipe, DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, Output } from '@angular/core';
import { ProcurementRequest } from '../../models/purchase-order.model';
import {
  ProcurementPaginationChange,
  ProcurementPaginationComponent
} from '../procurement-pagination/procurement-pagination.component';

@Component({
  selector: 'procurement-review-purchase-order',
  standalone: true,
  imports: [DecimalPipe, DatePipe, ProcurementPaginationComponent],
  templateUrl: './review-purchase-order.component.html',
  styleUrl: './review-purchase-order.component.scss'
})
export class ReviewPurchaseOrderComponent implements OnDestroy {
  @Input() orders: ProcurementRequest[] = [];
  @Input() pageNumber = 1;
  @Input() pageSize = 10;
  @Input() totalCount = 0;
  @Output() readonly requestSelected = new EventEmitter<ProcurementRequest>();
  @Output() readonly paginationChange = new EventEmitter<ProcurementPaginationChange>();
  message: string | null = null;
  private messageTimeout: ReturnType<typeof setTimeout> | null = null;

  selectRequest(request: ProcurementRequest): void {
    if (!request.persisted) {
      return;
    }

    if (this.isDeliveredStatus(request.status)) {
      this.showMessage('Order is delivered and Please Update the Inventory before proceeding.');
      return;
    }

    this.requestSelected.emit(request);
  }

  dismissMessage(): void {
    this.clearMessageTimeout();
    this.message = null;
  }

  ngOnDestroy(): void {
    this.clearMessageTimeout();
  }

  isDeliveredStatus(status: string): boolean {
    const normalizedStatus = status.trim().toLowerCase();
    return normalizedStatus === '4' || normalizedStatus === 'delivered';
  }

  private showMessage(message: string): void {
    this.clearMessageTimeout();
    this.message = message;
    this.messageTimeout = setTimeout(() => this.dismissMessage(), 5000);
  }

  private clearMessageTimeout(): void {
    if (this.messageTimeout !== null) {
      clearTimeout(this.messageTimeout);
      this.messageTimeout = null;
    }
  }
}
