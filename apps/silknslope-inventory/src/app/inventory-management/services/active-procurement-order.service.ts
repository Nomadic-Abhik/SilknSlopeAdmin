import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { EMPTY, Observable, expand, map, reduce } from 'rxjs';
import { getProcurementApiBaseUrl } from './api-base-url';

export interface ActiveProcurementOrder {
  productCode: string;
  productQty: number;
  status: string;
  statusCode: number | null;
  inventoryRef: number | null;
}

interface ActiveProcurementOrdersPage {
  orders: ActiveProcurementOrder[];
  totalCount: number;
  pageNumber: number;
  hasMore: boolean;
}

const PROCUREMENT_ORDERS_PAGE_SIZE = 50;
const ACTIVE_ORDERS_API_BASE_URL = getProcurementApiBaseUrl();
const PROCUREMENT_ORDERS_URL = `${ACTIVE_ORDERS_API_BASE_URL}/ProcurementMaster/procurement-orders`;

@Injectable({ providedIn: 'root' })
export class ActiveProcurementOrderService {
  constructor(private readonly http: HttpClient) {}

  getActiveProcurementOrders(): Observable<ActiveProcurementOrder[]> {
    return this.getPage(1).pipe(
      expand((page) => page.hasMore ? this.getPage(page.pageNumber + 1) : EMPTY),
      reduce((orders, page) => orders.concat(page.orders), [] as ActiveProcurementOrder[])
    );
  }

  private getPage(pageNumber: number): Observable<ActiveProcurementOrdersPage> {
    const params = new HttpParams()
      .set('currentState', 'active')
      .set('pageNumber', pageNumber)
      .set('pageSize', PROCUREMENT_ORDERS_PAGE_SIZE);

    return this.http.get<unknown>(PROCUREMENT_ORDERS_URL, { params }).pipe(
      map((response) => this.mapPage(response, pageNumber))
    );
  }

  private mapPage(response: unknown, pageNumber: number): ActiveProcurementOrdersPage {
    if (Array.isArray(response)) {
      return {
        orders: response.map((order, index) => this.mapOrder(order, index)),
        totalCount: response.length,
        pageNumber,
        hasMore: false
      };
    }

    if (!response || typeof response !== 'object') {
      throw new Error('Procurement API returned an invalid active-orders response.');
    }

    const page = response as Record<string, unknown>;
    if (!('items' in page) && !('totalCount' in page)) {
      return {
        orders: [this.mapOrder(page, 0)],
        totalCount: 1,
        pageNumber,
        hasMore: false
      };
    }

    const totalCount = page['totalCount'];
    if (typeof totalCount !== 'number' || !Number.isInteger(totalCount) || totalCount < 0) {
      throw new Error('Procurement API returned an invalid active-orders total count.');
    }

    if (!Array.isArray(page['items'])) {
      throw new Error('Procurement API returned an invalid active-orders page.');
    }

    return {
      orders: page['items'].map((order, index) => this.mapOrder(order, index)),
      totalCount,
      pageNumber,
      hasMore: pageNumber * PROCUREMENT_ORDERS_PAGE_SIZE < totalCount
    };
  }

  private mapOrder(value: unknown, index: number): ActiveProcurementOrder {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error(`Procurement API returned an invalid active order at item ${index + 1}.`);
    }

    const order = value as Record<string, unknown>;
    const productCode = order['productCode'];
    if (typeof productCode !== 'string' || !productCode.trim()) {
      throw new Error(`Procurement API returned an active order with a missing product code at item ${index + 1}.`);
    }

    const rawProductQty = order['productQty'];
    const productQty = typeof rawProductQty === 'number' ||
      (typeof rawProductQty === 'string' && rawProductQty.trim())
      ? Number(rawProductQty)
      : Number.NaN;
    if (!Number.isFinite(productQty) || productQty < 1) {
      throw new Error(`Procurement API returned an invalid product quantity at item ${index + 1}.`);
    }

    const status = order['status'];
    if (typeof status !== 'string' || !status.trim()) {
      throw new Error(`Procurement API returned an active order with a missing status at item ${index + 1}.`);
    }

    const rawStatusCode = order['statusCode'];
    const statusCodeValue = typeof rawStatusCode === 'number' ||
      (typeof rawStatusCode === 'string' && rawStatusCode.trim())
      ? Number(rawStatusCode)
      : Number.NaN;
    const statusCode = Number.isInteger(statusCodeValue) ? statusCodeValue : null;

    const rawInventoryRef = order['inventoryRef'];
    const inventoryRefValue = typeof rawInventoryRef === 'number' ||
      (typeof rawInventoryRef === 'string' && rawInventoryRef.trim())
      ? Number(rawInventoryRef)
      : Number.NaN;
    const inventoryRef = Number.isFinite(inventoryRefValue) ? inventoryRefValue : null;

    return {
      productCode: productCode.trim(),
      productQty,
      status: status.trim(),
      statusCode,
      inventoryRef
    };
  }
}
