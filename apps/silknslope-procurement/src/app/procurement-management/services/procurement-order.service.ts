import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, isDevMode } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  ProcurementRequest,
  UpdateProcurementOrderPayload
} from '../models/purchase-order.model';

export type ProcurementRequestState = 'active' | 'past';

interface ProcurementStatusDto {
  status: string;
}

function getApiBaseUrl(): string {
  return isDevMode() ? 'http://localhost:5007/api' : '/api';
}

function getProcurementMasterUrl(): string {
  return `${getApiBaseUrl()}/ProcurementMaster`;
}

@Injectable({ providedIn: 'root' })
export class ProcurementOrderService {
  constructor(private readonly http: HttpClient) {}

  getProcurementStatuses(): Observable<string[]> {
    return this.http.get<ProcurementStatusDto[] | ProcurementStatusDto>(
      `${getApiBaseUrl()}/ProcurementMaster/procurement-status`
    ).pipe(
      map((statuses) => {
        if (!statuses || typeof statuses !== 'object') {
          throw new Error('Product master API returned an invalid procurement status list.');
        }

        const statusList = Array.isArray(statuses) ? statuses : [statuses];
        return statusList.map((item, index) => {
          if (typeof item?.status !== 'string' || !item.status.trim()) {
            throw new Error(`Product master API returned an invalid procurement status at item ${index + 1}.`);
          }

          return item.status.trim();
        });
      })
    );
  }

  getProcurementOrders(currentState: ProcurementRequestState): Observable<ProcurementRequest[]> {
    const params = new HttpParams().set('currentState', currentState);
    return this.http.get<unknown>(`${getProcurementMasterUrl()}/procurement-orders`, { params }).pipe(
      map((response) => this.mapOrders(response))
    );
  }

  updateProcurementOrder(
    orderId: string,
    payload: UpdateProcurementOrderPayload
  ): Observable<unknown> {
    const url = `${getProcurementMasterUrl()}/${encodeURIComponent(orderId)}`;
    return this.http.put<unknown>(url, payload);
  }

  private mapOrders(response: unknown): ProcurementRequest[] {
    if (!Array.isArray(response)) {
      throw new Error('Procurement orders API returned an invalid order list.');
    }

    return response.map((item, index) => this.mapOrder(item, index));
  }

  private mapOrder(value: unknown, index: number): ProcurementRequest {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error(`Procurement orders API returned an invalid order at item ${index + 1}.`);
    }

    const dto = value as Record<string, unknown>;
    const idValue = dto['_id'];
    const objectId = idValue && typeof idValue === 'object' && !Array.isArray(idValue)
      ? (idValue as Record<string, unknown>)['$oid']
      : undefined;
    const orderId = this.getRequiredText('order ID', typeof idValue === 'string' ? idValue : objectId);
    const productWeight = this.getNumber('product weight', dto['productWeight'], 1);
    const productQty = this.getNumber('product quantity', dto['productQty'], 1);
    const price = this.getNumber('price', dto['Price']);
    const delivery = this.getNumber('delivery charge', dto['Delivery']);
    const tax = this.getNumber('tax', dto['Tax']);
    const misc = this.getNumber('miscellaneous charge', dto['Misc']);

    return {
      orderId,
      persisted: true,
      supplierName: this.getRequiredText('supplier name', dto['supplierName']),
      productCode: this.getRequiredText('product code', dto['productCode']),
      categoryCode: this.getRequiredText('category code', dto['categoryCode']),
      categoryName: this.getRequiredText('category name', dto['CategoryName']),
      processCode: this.getRequiredText('process code', dto['processCode']),
      processName: this.getRequiredText('process name', dto['ProcessName']),
      productWeight,
      productQty,
      batchNumber: this.getText('batch number', dto['batchNumber']),
      batchEntryDate: this.getText('batch entry date', dto['batchEntryDate']),
      invoiceNo: this.getText('invoice number', dto['invoiceNo']),
      status: this.getRequiredText('status', dto['status']),
      price,
      delivery,
      tax,
      misc,
      totalProcurementCost: price * productQty + delivery + tax + misc
    };
  }

  private getRequiredText(field: string, value: unknown): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error(`Procurement orders API returned an order with a missing ${field}.`);
    }

    return value.trim();
  }

  private getText(field: string, value: unknown): string {
    if (typeof value !== 'string') {
      throw new Error(`Procurement orders API returned an invalid ${field}.`);
    }

    return value.trim();
  }

  private getNumber(field: string, value: unknown, minimum = 0): number {
    const numberValue = typeof value === 'number' || (typeof value === 'string' && value.trim())
      ? Number(value)
      : Number.NaN;

    if (!Number.isFinite(numberValue) || numberValue < minimum) {
      throw new Error(`Procurement orders API returned an invalid ${field}.`);
    }

    return numberValue;
  }
}
