import { DecimalPipe, DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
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
export class ReviewPurchaseOrderComponent {
  @Input() orders: ProcurementRequest[] = [];
  @Input() pageNumber = 1;
  @Input() pageSize = 5;
  @Input() totalCount = 0;
  @Output() readonly requestSelected = new EventEmitter<ProcurementRequest>();
  @Output() readonly paginationChange = new EventEmitter<ProcurementPaginationChange>();

  selectRequest(request: ProcurementRequest): void {
    if (request.persisted) {
      this.requestSelected.emit(request);
    }
  }
}
