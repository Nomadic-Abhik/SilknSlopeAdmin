import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { AddInventoryPayload, InventoryPage, InventoryRecord, InventoryStockFilter } from '../inventory.models';
import { getInventoryApiBaseUrl, getProcurementApiBaseUrl } from './api-base-url';

const INVENTORY_COLLECTION_PATH = '/InventoryMaster';

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly procurementUrl = `${getProcurementApiBaseUrl()}${INVENTORY_COLLECTION_PATH}`;
  private readonly inventoryUrl = `${getInventoryApiBaseUrl()}${INVENTORY_COLLECTION_PATH}`;

  constructor(private readonly http: HttpClient) {}

  addInventory(payload: AddInventoryPayload): Observable<unknown> {
    return this.http.post<unknown>(this.inventoryUrl, payload);
  }

  getInventoryRecords(
    stockFilter: InventoryStockFilter,
    pageNumber = 1,
    pageSize = 10
  ): Observable<InventoryPage> {
    const params = new HttpParams()
      .set('pageNumber', pageNumber)
      .set('pageSize', pageSize)
      .set('stockFilter', stockFilter);

    return this.http.get<unknown>(this.procurementUrl, { params }).pipe(
      map((response) => this.mapInventoryPage(response, stockFilter))
    );
  }

  private mapInventoryPage(response: unknown, stockFilter: InventoryStockFilter): InventoryPage {
    if (typeof response !== 'object' || response === null || Array.isArray(response)) {
      throw new Error('Inventory API returned an invalid paged response.');
    }

    const page = response as Record<string, unknown>;
    if (!Array.isArray(page['items'])) {
      throw new Error('Inventory API response is missing its items array.');
    }

    const totalCount = page['totalCount'];
    if (typeof totalCount !== 'number' || !Number.isInteger(totalCount) || totalCount < 0) {
      throw new Error('Inventory API response has an invalid total count.');
    }

    const items = page['items'].map((item, index) => {
      if (typeof item !== 'object' || item === null || Array.isArray(item)) {
        throw new Error(`Inventory API returned an invalid record at item ${index + 1}.`);
      }

      const currentStock = (item as Record<string, unknown>)['currentStock'];
      if (typeof currentStock !== 'number' || !Number.isFinite(currentStock) || currentStock < 0) {
        throw new Error(`Inventory record at item ${index + 1} has an invalid current stock.`);
      }

      if (stockFilter === 'registered' && currentStock === 0) {
        throw new Error(`Inventory API returned a zero-stock record for the registered filter at item ${index + 1}.`);
      }

      if (stockFilter === 'past' && currentStock !== 0) {
        throw new Error(`Inventory API returned a non-zero-stock record for the past filter at item ${index + 1}.`);
      }

      return item as InventoryRecord;
    });

    if (totalCount < items.length) {
      throw new Error('Inventory API response has fewer total records than returned items.');
    }

    return { items, totalCount };
  }
}
