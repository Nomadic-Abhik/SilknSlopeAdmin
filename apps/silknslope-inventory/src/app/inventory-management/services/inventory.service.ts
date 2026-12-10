import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import {
  AddInventoryPayload,
  CurrentInventoryRecord,
  InventoryListFilter
} from '../inventory.models';
import { getInventoryApiBaseUrl } from './api-base-url';

const INVENTORY_COLLECTION_PATH = '/InventoryMaster';

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly inventoryUrl = `${getInventoryApiBaseUrl()}${INVENTORY_COLLECTION_PATH}`;

  constructor(private readonly http: HttpClient) {}

  addInventory(payload: AddInventoryPayload): Observable<unknown> {
    return this.http.post<unknown>(this.inventoryUrl + '/add-inventory', payload);
  }

  getInventoryList(productCode: string, currentState: string): Observable<CurrentInventoryRecord[]> {
    return this.http.post<unknown>(`${this.inventoryUrl}/inventory-list`, {
      productCode,
      currentState
    }).pipe(map((response) => this.mapInventoryList(response)));
  }

  private mapInventoryList(response: unknown): CurrentInventoryRecord[] {
    const records = Array.isArray(response)
      ? response
      : typeof response === 'object' && response !== null && !Array.isArray(response) &&
          Array.isArray((response as Record<string, unknown>)['items'])
        ? (response as Record<string, unknown>)['items'] as unknown[]
        : response && typeof response === 'object' && !Array.isArray(response)
          ? [response]
          : null;

    if (!records) {
      throw new Error('Inventory API returned an invalid inventory list.');
    }

    return records.map((value, index) => {
      if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        throw new Error(`Inventory API returned an invalid record at item ${index + 1}.`);
      }

      const record = value as Record<string, unknown>;
      const productCode = record['productCode'];
      const productName = record['productName'];
      const productWeight = record['productWeight'];
      const batchNumber = record['batchNumber'];
      const currentStock = record['currentStock'];
      const rawMrp = record['mrp'];
      const mrp = typeof rawMrp === 'number' || (typeof rawMrp === 'string' && rawMrp.trim())
        ? Number(rawMrp)
        : Number.NaN;
      const rawInventoryRef = record['inventoryRef'];
      const inventoryRef = typeof rawInventoryRef === 'number' ||
        (typeof rawInventoryRef === 'string' && rawInventoryRef.trim())
        ? Number(rawInventoryRef)
        : Number.NaN;

      if (typeof productCode !== 'string' || !productCode.trim() ||
          typeof productName !== 'string' || !productName.trim() ||
          typeof batchNumber !== 'string' || !batchNumber.trim()) {
        throw new Error(`Inventory API returned an incomplete record at item ${index + 1}.`);
      }
      if (typeof productWeight !== 'number' || !Number.isFinite(productWeight) || productWeight < 0 ||
          typeof currentStock !== 'number' || !Number.isFinite(currentStock) || currentStock < 0 ||
          !Number.isFinite(mrp) || mrp < 0 ||
          !Number.isFinite(inventoryRef)) {
        throw new Error(`Inventory API returned invalid quantities at item ${index + 1}.`);
      }

      return {
        productCode,
        productName,
        productWeight,
        batchNumber,
        mrp,
        currentStock,
        addedOn: this.mapInventoryDate(record['addedOn'], 'addedOn', index),
        modifiedOn: this.mapInventoryDate(record['modifiedOn'], 'modifiedOn', index),
        inventoryRef
      };
    });
  }

  private mapInventoryDate(value: unknown, field: string, index: number): string {
    const dateValue = typeof value === 'string'
      ? value
      : typeof value === 'object' && value !== null && !Array.isArray(value)
        ? (value as Record<string, unknown>)['$date']
        : null;

    if (typeof dateValue !== 'string' || !dateValue.trim() || !Number.isFinite(Date.parse(dateValue))) {
      throw new Error(`Inventory API returned an invalid ${field} date at item ${index + 1}.`);
    }

    return dateValue;
  }
}
