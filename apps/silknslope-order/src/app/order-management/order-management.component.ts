import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { Order } from './models/order.model';
import { OrderService } from './services/order.service';

@Component({
  selector: 'orders-order-management',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './order-management.component.html',
  styleUrl: './order-management.component.scss'
})
export class OrderManagementComponent implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly destroyRef = inject(DestroyRef);

  orders: Order[] = [];
  loadError: string | null = null;
  loading = false;
  pageNumber = 1;
  pageSize = 10;
  totalCount = 0;
  readonly pageSizeOptions = [10, 20, 30];
  readonly searchControl = new FormControl('', { nonNullable: true });
  private loadId = 0;

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.totalCount / this.pageSize));
  }

  get firstItem(): number {
    return this.totalCount === 0 ? 0 : (this.pageNumber - 1) * this.pageSize + 1;
  }

  get lastItem(): number {
    return Math.min(this.pageNumber * this.pageSize, this.totalCount);
  }

  ngOnInit(): void {
    this.loadOrders();
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(() => {
      this.pageNumber = 1;
      this.loadOrders();
    });
  }

  loadOrders(): void {
    const loadId = ++this.loadId;
    this.loading = true;
    this.loadError = null;
    this.orderService.getOrders(
      this.pageNumber,
      this.pageSize,
      this.searchControl.value
    ).subscribe({
      next: (page) => {
        if (loadId !== this.loadId) {
          return;
        }

        const lastPage = Math.max(1, Math.ceil(page.totalCount / this.pageSize));
        if (this.pageNumber > lastPage) {
          this.pageNumber = lastPage;
          this.loadOrders();
          return;
        }

        this.orders = page.orders;
        this.totalCount = page.totalCount;
        this.loading = false;
      },
      error: (error: unknown) => {
        if (loadId !== this.loadId) {
          return;
        }

        console.error('Unable to load orders.', error);
        this.loadError = 'Unable to load orders. Refresh the page to try again.';
        this.loading = false;
      }
    });
  }

  setPage(pageNumber: number): void {
    const nextPage = Math.min(Math.max(pageNumber, 1), this.totalPages);
    if (nextPage !== this.pageNumber) {
      this.pageNumber = nextPage;
      this.loadOrders();
    }
  }

  setPageSize(pageSize: number): void {
    if (this.pageSizeOptions.includes(pageSize) && pageSize !== this.pageSize) {
      this.pageSize = pageSize;
      this.pageNumber = 1;
      this.loadOrders();
    }
  }

  onPageSizeChange(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.setPageSize(Number(event.target.value));
    }
  }
}
