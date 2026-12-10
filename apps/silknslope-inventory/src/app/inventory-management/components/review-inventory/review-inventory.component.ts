import { Component, OnInit } from '@angular/core';

import { InventoryPage, InventoryRecord, InventoryStockFilter } from '../../inventory.models';
import { InventoryService } from '../../services/inventory.service';

@Component({
  selector: 'app-review-inventory',
  templateUrl: './review-inventory.component.html',
  styleUrls: ['./review-inventory.component.scss'],
  standalone: false
})
export class ReviewInventoryComponent implements OnInit {
  stockRegisteredRecords: InventoryRecord[] = [];
  pastInventoryRecords: InventoryRecord[] = [];
  readonly pageSizeOptions = [10, 25, 50];
  stockRegisteredPageNumber = 1;
  stockRegisteredPageSize = 10;
  stockRegisteredTotalCount = 0;
  stockRegisteredLoading = true;
  stockRegisteredLoadError: string | null = null;
  pastInventoryPageNumber = 1;
  pastInventoryPageSize = 10;
  pastInventoryTotalCount = 0;
  pastInventoryLoading = true;
  pastInventoryLoadError: string | null = null;
  private stockRegisteredRequestId = 0;
  private pastInventoryRequestId = 0;

  constructor(private readonly inventoryService: InventoryService) {}

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.loadStockRegistered();
    this.loadPastInventory();
  }

  get stockRegisteredTotalPages(): number {
    return Math.max(1, Math.ceil(this.stockRegisteredTotalCount / this.stockRegisteredPageSize));
  }

  get pastInventoryTotalPages(): number {
    return Math.max(1, Math.ceil(this.pastInventoryTotalCount / this.pastInventoryPageSize));
  }

  goToStockRegisteredPage(pageNumber: number): void {
    if (pageNumber < 1 || pageNumber > this.stockRegisteredTotalPages || this.stockRegisteredLoading) {
      return;
    }

    this.stockRegisteredPageNumber = pageNumber;
    this.loadStockRegistered();
  }

  goToPastInventoryPage(pageNumber: number): void {
    if (pageNumber < 1 || pageNumber > this.pastInventoryTotalPages || this.pastInventoryLoading) {
      return;
    }

    this.pastInventoryPageNumber = pageNumber;
    this.loadPastInventory();
  }

  changeStockRegisteredPageSize(pageSizeValue: string): void {
    const pageSize = Number(pageSizeValue);
    if (!this.pageSizeOptions.includes(pageSize) || pageSize === this.stockRegisteredPageSize) {
      return;
    }

    this.stockRegisteredPageSize = pageSize;
    this.stockRegisteredPageNumber = 1;
    this.loadStockRegistered();
  }

  changePastInventoryPageSize(pageSizeValue: string): void {
    const pageSize = Number(pageSizeValue);
    if (!this.pageSizeOptions.includes(pageSize) || pageSize === this.pastInventoryPageSize) {
      return;
    }

    this.pastInventoryPageSize = pageSize;
    this.pastInventoryPageNumber = 1;
    this.loadPastInventory();
  }

  private loadStockRegistered(): void {
    this.stockRegisteredLoading = true;
    this.stockRegisteredLoadError = null;
    this.stockRegisteredRecords = [];
    this.stockRegisteredTotalCount = 0;
    this.loadPage('registered', this.stockRegisteredPageNumber, this.stockRegisteredPageSize, ++this.stockRegisteredRequestId);
  }

  private loadPastInventory(): void {
    this.pastInventoryLoading = true;
    this.pastInventoryLoadError = null;
    this.pastInventoryRecords = [];
    this.pastInventoryTotalCount = 0;
    this.loadPage('past', this.pastInventoryPageNumber, this.pastInventoryPageSize, ++this.pastInventoryRequestId);
  }

  private loadPage(
    stockFilter: InventoryStockFilter,
    pageNumber: number,
    pageSize: number,
    requestId: number
  ): void {
    this.inventoryService.getInventoryRecords(stockFilter, pageNumber, pageSize).subscribe({
      next: (page) => {
        if (!this.isCurrentRequest(stockFilter, requestId)) {
          return;
        }

        this.setPageResults(stockFilter, page);
      },
      error: (error: unknown) => {
        if (!this.isCurrentRequest(stockFilter, requestId)) {
          return;
        }

        console.error(`Unable to load ${stockFilter} inventory.`, error);
        this.setPageError(stockFilter);
      }
    });
  }

  private isCurrentRequest(stockFilter: InventoryStockFilter, requestId: number): boolean {
    return stockFilter === 'registered'
      ? requestId === this.stockRegisteredRequestId
      : requestId === this.pastInventoryRequestId;
  }

  private setPageResults(stockFilter: InventoryStockFilter, page: InventoryPage): void {
    if (stockFilter === 'registered') {
      this.stockRegisteredRecords = page.items;
      this.stockRegisteredTotalCount = page.totalCount;
      this.stockRegisteredLoading = false;
      return;
    }

    this.pastInventoryRecords = page.items;
    this.pastInventoryTotalCount = page.totalCount;
    this.pastInventoryLoading = false;
  }

  private setPageError(stockFilter: InventoryStockFilter): void {
    if (stockFilter === 'registered') {
      this.stockRegisteredLoadError = 'Unable to load current inventory records. Refresh the page to try again.';
      this.stockRegisteredLoading = false;
      return;
    }

    this.pastInventoryLoadError = 'Unable to load past inventory. Refresh the page to try again.';
    this.pastInventoryLoading = false;
  }
}
