import { DecimalPipe, DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ProcurementRequest } from '../../models/purchase-order.model';
import {
  ProcurementPaginationChange,
  ProcurementPaginationComponent
} from '../procurement-pagination/procurement-pagination.component';

@Component({
  selector: 'procurement-review-purchase-order-history',
  standalone: true,
  imports: [DecimalPipe, DatePipe, ProcurementPaginationComponent],
  templateUrl: './review-purchase-order-history.component.html',
  styleUrl: './review-purchase-order-history.component.scss'
})
export class ReviewPurchaseOrderHistoryComponent {
  @Input() orders: ProcurementRequest[] = [];
  @Input() pageNumber = 1;
  @Input() pageSize = 10;
  @Input() totalCount = 0;
  @Output() readonly paginationChange = new EventEmitter<ProcurementPaginationChange>();
}
