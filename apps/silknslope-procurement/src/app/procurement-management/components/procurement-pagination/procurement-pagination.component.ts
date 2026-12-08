import { Component, EventEmitter, Input, Output } from '@angular/core';

export interface ProcurementPaginationChange {
  pageNumber: number;
  pageSize: number;
}

@Component({
  selector: 'procurement-pagination',
  standalone: true,
  templateUrl: './procurement-pagination.component.html',
  styleUrl: './procurement-pagination.component.scss'
})
export class ProcurementPaginationComponent {
  @Input() pageNumber = 1;
  @Input() pageSize = 10;
  @Input() totalCount = 0;
  @Output() readonly paginationChange = new EventEmitter<ProcurementPaginationChange>();

  readonly pageSizeOptions = [5, 10, 20];

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.totalCount / this.pageSize));
  }

  get firstItem(): number {
    return this.totalCount === 0 ? 0 : (this.pageNumber - 1) * this.pageSize + 1;
  }

  get lastItem(): number {
    return Math.min(this.pageNumber * this.pageSize, this.totalCount);
  }

  setPage(pageNumber: number): void {
    const nextPage = Math.min(Math.max(pageNumber, 1), this.totalPages);
    if (nextPage !== this.pageNumber) {
      this.paginationChange.emit({ pageNumber: nextPage, pageSize: this.pageSize });
    }
  }

  setPageSize(pageSize: number): void {
    if (this.pageSizeOptions.includes(pageSize) && pageSize !== this.pageSize) {
      this.paginationChange.emit({ pageNumber: 1, pageSize });
    }
  }

  onPageSizeChange(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) {
      return;
    }

    this.setPageSize(Number(event.target.value));
  }
}
