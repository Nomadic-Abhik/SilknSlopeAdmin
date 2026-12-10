import { Component } from '@angular/core';

import { CurrentInventoryRecord, InventoryListFilter } from '../../inventory.models';
import { InventoryService } from '../../services/inventory.service';

@Component({
  selector: 'app-review-inventory',
  templateUrl: './review-inventory.component.html',
  styleUrls: ['./review-inventory.component.scss'],
  standalone: false
})
export class ReviewInventoryComponent {
  stockRegisteredRecords: CurrentInventoryRecord[] = [];
  pastInventoryRecords: CurrentInventoryRecord[] = [];
  readonly pageSizeOptions = [10, 25, 50];
  selectedProductCode = '';
  stockRegisteredPageNumber = 1;
  stockRegisteredPageSize = 10;
  stockRegisteredTotalCount = 0;
  stockRegisteredLoading = false;
  stockRegisteredLoadError: string | null = null;
  pastInventoryPageNumber = 1;
  pastInventoryPageSize = 10;
  pastInventoryTotalCount = 0;
  pastInventoryLoading = false;
  pastInventoryLoadError: string | null = null;
  private stockRegisteredRequestId = 0;
  private pastInventoryRequestId = 0;
  private allStockRegisteredRecords: CurrentInventoryRecord[] = [];
  private allPastInventoryRecords: CurrentInventoryRecord[] = [];

  constructor(private readonly inventoryService: InventoryService) {}

  selectProductCode(productCode: string): void {
    this.selectedProductCode = productCode;
    this.stockRegisteredPageNumber = 1;
    this.pastInventoryPageNumber = 1;
    this.loadCurrentStock();
    this.loadPastInventory();
  }

  refresh(): void {
    if (!this.selectedProductCode) {
      return;
    }

    this.loadCurrentStock();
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
    this.updateStockRegisteredPage();
  }

  goToPastInventoryPage(pageNumber: number): void {
    if (pageNumber < 1 || pageNumber > this.pastInventoryTotalPages || this.pastInventoryLoading) {
      return;
    }

    this.pastInventoryPageNumber = pageNumber;
    this.updatePastInventoryPage();
  }

  changeStockRegisteredPageSize(pageSizeValue: string): void {
    const pageSize = Number(pageSizeValue);
    if (!this.pageSizeOptions.includes(pageSize) || pageSize === this.stockRegisteredPageSize) {
      return;
    }

    this.stockRegisteredPageSize = pageSize;
    this.stockRegisteredPageNumber = 1;
    this.updateStockRegisteredPage();
  }

  changePastInventoryPageSize(pageSizeValue: string): void {
    const pageSize = Number(pageSizeValue);
    if (!this.pageSizeOptions.includes(pageSize) || pageSize === this.pastInventoryPageSize) {
      return;
    }

    this.pastInventoryPageSize = pageSize;
    this.pastInventoryPageNumber = 1;
    this.updatePastInventoryPage();
  }

  private loadCurrentStock(): void {
    const requestId = ++this.stockRegisteredRequestId;
    if (!this.selectedProductCode) {
      this.stockRegisteredLoading = false;
      this.stockRegisteredRecords = [];
      this.allStockRegisteredRecords = [];
      this.stockRegisteredTotalCount = 0;
      this.stockRegisteredLoadError = null;
      return;
    }

    this.stockRegisteredLoading = true;
    this.stockRegisteredLoadError = null;
    this.stockRegisteredRecords = [];
    this.stockRegisteredTotalCount = 0;
    this.inventoryService.getInventoryList(this.selectedProductCode, 'active').subscribe({
      next: (records) => {
        if (requestId !== this.stockRegisteredRequestId) {
          return;
        }

        this.allStockRegisteredRecords = records;
        this.stockRegisteredTotalCount = records.length;
        this.updateStockRegisteredPage();
        this.stockRegisteredLoading = false;
      },
      error: (error: unknown) => {
        if (requestId !== this.stockRegisteredRequestId) {
          return;
        }

        console.error(`Unable to load current inventory for "${this.selectedProductCode}".`, error);
        this.stockRegisteredLoadError = 'Unable to load current inventory records. Refresh the page to try again.';
        this.stockRegisteredLoading = false;
      }
    });
  }

  private loadPastInventory(): void {
    const requestId = ++this.pastInventoryRequestId;
    if (!this.selectedProductCode) {
      this.pastInventoryLoading = false;
      this.pastInventoryRecords = [];
      this.allPastInventoryRecords = [];
      this.pastInventoryTotalCount = 0;
      this.pastInventoryLoadError = null;
      return;
    }

    this.pastInventoryLoading = true;
    this.pastInventoryLoadError = null;
    this.pastInventoryRecords = [];
    this.pastInventoryTotalCount = 0;
    this.inventoryService.getInventoryList(this.selectedProductCode, 'past').subscribe({
      next: (page) => {
        if (requestId !== this.pastInventoryRequestId) {
          return;
        }

        this.allPastInventoryRecords = page;
        this.pastInventoryTotalCount = page.length;
        this.updatePastInventoryPage();
        this.pastInventoryLoading = false;
      },
      error: (error: unknown) => {
        if (requestId !== this.pastInventoryRequestId) {
          return;
        }

        console.error(`Unable to load past inventory for "${this.selectedProductCode}".`, error);
        this.pastInventoryLoadError = 'Unable to load past inventory. Refresh the page to try again.';
        this.pastInventoryLoading = false;
      }
    });
  }

  private updateStockRegisteredPage(): void {
    const startIndex = (this.stockRegisteredPageNumber - 1) * this.stockRegisteredPageSize;
    this.stockRegisteredRecords = this.allStockRegisteredRecords.slice(
      startIndex,
      startIndex + this.stockRegisteredPageSize
    );
  }

  private updatePastInventoryPage(): void {
    const startIndex = (this.pastInventoryPageNumber - 1) * this.pastInventoryPageSize;
    this.pastInventoryRecords = this.allPastInventoryRecords.slice(
      startIndex,
      startIndex + this.pastInventoryPageSize
    );
  }
}
