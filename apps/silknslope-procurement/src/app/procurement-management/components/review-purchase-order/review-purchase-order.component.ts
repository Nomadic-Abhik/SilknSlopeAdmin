import { DecimalPipe, DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ProcurementRequest } from '../../models/purchase-order.model';

@Component({
  selector: 'procurement-review-purchase-order',
  standalone: true,
  imports: [DecimalPipe, DatePipe],
  templateUrl: './review-purchase-order.component.html',
  styleUrl: './review-purchase-order.component.scss'
})
export class ReviewPurchaseOrderComponent {
  @Input() orders: ProcurementRequest[] = [];
  @Output() readonly requestSelected = new EventEmitter<ProcurementRequest>();

  selectRequest(request: ProcurementRequest): void {
    if (request.persisted) {
      this.requestSelected.emit(request);
    }
  }
}
