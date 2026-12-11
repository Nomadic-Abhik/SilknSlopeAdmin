import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, isDevMode } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  PurchaseOrderDetails,
  ProcurementOrdersPage,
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
          throw new Error('Procurement API returned an invalid status list.');
        }

        const statusList = Array.isArray(statuses) ? statuses : [statuses];
        return statusList.map((item, index) => {
          if (typeof item?.status !== 'string' || !item.status.trim()) {
            throw new Error(`Procurement API returned an invalid status at item ${index + 1}.`);
          }

          return item.status.trim();
        });
      })
    );
  }

  getProcurementOrders(
    currentState: ProcurementRequestState,
    pageNumber = 1,
    pageSize = 10
  ): Observable<ProcurementOrdersPage> {
    const params = new HttpParams()
      .set('currentState', currentState)
      .set('pageNumber', pageNumber)
      .set('pageSize', pageSize);
    return this.http.get<unknown>(`${getProcurementMasterUrl()}/procurement-orders`, { params }).pipe(
      map((response) => this.mapOrdersPage(response))
    );
  }

  createProcurementOrder(order: PurchaseOrderDetails): Observable<unknown> {
    return this.http.post<unknown>(
      `${getProcurementMasterUrl()}/procurement-orders`,
      {
        inventoryRef: order.inventoryRef,
        supplierName: order.supplier,
        productCode: order.productCode,
        categoryCode: order.productCategory,
        processCode: order.process,
        productWeight: order.productWeight,
        productQty: order.quantity,
        invoiceNo: order.invoiceNo,
        status: order.status,
        orderDate: order.orderDate,
        deliveryDate: order.deliveryDate,
        price: order.price,
        deliveryCharge: order.deliveryCharge,
        tax: order.totalTax,
        misc: order.miscCharge
      }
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

  private mapOrdersPage(response: unknown): ProcurementOrdersPage {
    if (Array.isArray(response)) {
      const orders = this.mapOrders(response);
      return { orders, totalCount: orders.length };
    }

    if (!response || typeof response !== 'object') {
      throw new Error('Procurement orders API returned an invalid page.');
    }

    const page = response as Record<string, unknown>;
    if (!('items' in page) && !('totalCount' in page)) {
      return {
        orders: [this.mapOrder(page, 0)],
        totalCount: 1
      };
    }

    const totalCount = page['totalCount'];
    if (typeof totalCount !== 'number' || !Number.isInteger(totalCount) || totalCount < 0) {
      throw new Error('Procurement orders API returned an invalid total count.');
    }

    return {
      orders: this.mapOrders(page['items']),
      totalCount
    };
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
    const price = this.getNumber('price', dto['Price'] ?? dto['price']);
    const deliveryCharge = this.getNumber(
      'delivery charge',
      dto['deliveryCharge'] ?? dto['DeliveryCharge'] ?? dto['delivery'] ?? dto['Delivery']
    );
    const tax = this.getNumber('tax', dto['tax'] ?? dto['Tax']);
    const misc = this.getNumber('miscellaneous charge', dto['misc'] ?? dto['Misc']);
    const totalProcurementCost = price * productQty + deliveryCharge + tax + misc;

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
      invoiceNo: this.getText('invoice number', dto['invoiceNo']),
      status: this.getRequiredText('status', dto['status']),
      orderDate: this.getDateText('order date', dto['orderDate']),
      deliveryDate: this.getDateText('delivery date', dto['deliveryDate']),
      price,
      deliveryCharge,
      tax,
      misc,
      totalProcurementCost: Math.round((totalProcurementCost + Number.EPSILON) * 100) / 100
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

  private getDateText(field: string, value: unknown): string {
    if (value === null || value === undefined || value === '') {
      return '';
    }

    const dateValue = typeof value === 'string'
      ? value
      : typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)['$date']
        : null;

    if (typeof dateValue !== 'string' || !dateValue.trim()) {
      return '';
    }

    const normalized = dateValue.trim();
    const dateOnly = normalized.match(/^(\d{4}-\d{2}-\d{2})(?:T.*)?$/)?.[1];
    if (dateOnly) {
      return dateOnly;
    }

    const parsed = new Date(normalized);
    if (!Number.isFinite(parsed.getTime())) {
      throw new Error(`Procurement orders API returned an invalid ${field}.`);
    }

    const localDate = new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000);
    return localDate.toISOString().slice(0, 10);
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
