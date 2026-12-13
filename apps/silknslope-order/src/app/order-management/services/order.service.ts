import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { EMPTY, expand, forkJoin, map, Observable, reduce } from 'rxjs';
import {
  CreateOrderPayload,
  Order,
  OrderOptions,
  OrderSource,
  OrderStatus,
  OrdersPage,
  PaymentType,
  ProductDetails
} from '../models/order.model';
import { getOrderApiBaseUrl, getProductApiBaseUrl } from './api-base-url';

interface LookupDto {
  id?: string | number;
  _id?: string | number;
  name?: string;
  statusName?: string;
  sourceName?: string;
}

interface OptionDto {
  name?: string;
  value?: string | number;
  weight?: number | string;
  categoryName?: string;
}

interface OrderOptionsDto {
  orderStatuses?: OptionDto[];
  orderSources?: OptionDto[];
  paymentTypes?: OptionDto[];
  productCodes?: OptionDto[];
}

interface ProductDto {
  productCode?: string;
  productName?: string;
  HSNCode?: string;
  productWeight?: number | string;
  price?: number | string;
}

interface ProcurementProductDto {
  productCode?: string;
  Price?: number | string;
  price?: number | string;
}

interface ProcurementProductPage {
  items: ProcurementProductDto[];
  pageNumber: number;
  hasMore: boolean;
}

interface OrderDto {
  orderId?: string;
  _id?: string;
  platformOrderId?: string;
  platformId?: string;
  customerName?: string;
  customer?: string;
  phone?: string;
  phoneNumber?: string;
  emailId?: string;
  email?: string;
  orderStatusId?: string;
  orderStatusName?: string;
  orderSourceId?: string;
  orderSourceName?: string;
  paymentTypeId?: string;
  paymentTypeName?: string;
  shipmentId?: string;
  items?: Array<{
    productCode?: string;
    productName?: string;
    productHsn?: string;
    productWeight?: number | string;
    mrp?: number | string;
    quantity?: number | string;
    discountPercent?: number | string;
    sellingPrice?: number | string;
    subTotal?: number | string;
  }>;
  createdAt?: string;
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly orderUrl = `${getOrderApiBaseUrl()}/OrderMaster`;
  private readonly productUrl = `${getProductApiBaseUrl()}/ProductMaster`;
  private readonly procurementUrl = `${getProductApiBaseUrl()}/ProcurementMaster`;

  constructor(private readonly http: HttpClient) {}

  getOrderOptions(): Observable<OrderOptions> {
    return this.http.get<OrderOptionsDto>(
      `${getOrderApiBaseUrl()}/OrderManagement/fetch-order-options`
    ).pipe(
      map((response) => ({
        orderStatuses: this.toOptions(response.orderStatuses, 'order status'),
        orderSources: this.toOptions(response.orderSources, 'order source'),
        paymentTypes: this.toOptions(response.paymentTypes, 'payment type'),
        productCodes: this.toProductCodeOptions(response.productCodes)
      }))
    );
  }

  getOrderStatuses(): Observable<OrderStatus[]> {
    return this.http.get<LookupDto[] | LookupDto>(`${this.orderUrl}/order-status`).pipe(
      map((response) => this.toLookupList<OrderStatus>(response, 'status'))
    );
  }

  getOrderSources(): Observable<OrderSource[]> {
    return this.http.get<LookupDto[] | LookupDto>(`${this.orderUrl}/order-source`).pipe(
      map((response) => this.toLookupList<OrderSource>(response, 'source'))
    );
  }

  getPaymentTypes(): Observable<PaymentType[]> {
    return this.http.get<LookupDto[] | LookupDto>(`${this.orderUrl}/payment-type`).pipe(
      map((response) => this.toLookupList<PaymentType>(response, 'payment'))
    );
  }

  getProductCodes(): Observable<string[]> {
    return this.http.get<Array<{ productCode?: string }> | { productCode?: string }>(
      `${this.productUrl}/procurement/products`
    ).pipe(
      map((response) => {
        const products = Array.isArray(response) ? response : [response];
        return products.map((product, index) => {
          const code = product?.productCode?.trim();
          if (!code) {
            throw new Error(`Product API returned an invalid code at item ${index + 1}.`);
          }
          return code;
        });
      })
    );
  }

  getProductByCode(productCode: string): Observable<ProductDetails> {
    return forkJoin({
      productResponse: this.http.get<ProductDto[] | ProductDto>(
        `${this.productUrl}/${encodeURIComponent(productCode)}`
      ),
      procurementProduct: this.getProcurementProductByCode(productCode)
    }).pipe(
      map(({ productResponse, procurementProduct }) => {
        const product = Array.isArray(productResponse) ? productResponse[0] : productResponse;
        if (!product) {
          throw new Error(`No product details found for "${productCode}".`);
        }

        const code = product.productCode?.trim();
        const name = product.productName?.trim();
        const productHsn = product.HSNCode?.trim();
        const productWeight = Number(product.productWeight);
        if (!code || !name || !productHsn || !Number.isFinite(productWeight) ||
          productWeight <= 0) {
          throw new Error(`Product API returned incomplete details for "${productCode}".`);
        }

        return {
          code,
          name,
          productHsn,
          productWeight,
          price: procurementProduct.price
        };
      })
    );
  }

  private getProcurementProductByCode(productCode: string): Observable<{ price: number }> {
    return this.getProcurementProductPage(1).pipe(
      expand((page) => page.hasMore ? this.getProcurementProductPage(page.pageNumber + 1) : EMPTY),
      reduce((items, page) => items.concat(page.items), [] as ProcurementProductDto[]),
      map((items) => {
        const item = items.find((candidate) =>
          candidate.productCode?.trim() === productCode.trim()
        );
        const price = Number(item?.Price ?? item?.price);
        if (!item || !Number.isFinite(price) || price < 0) {
          throw new Error(`Procurement API returned no valid price for "${productCode}".`);
        }

        return { price };
      })
    );
  }

  private getProcurementProductPage(pageNumber: number): Observable<ProcurementProductPage> {
    const params = new HttpParams()
      .set('currentState', 'active')
      .set('pageNumber', pageNumber)
      .set('pageSize', 50);

    return this.http.get<unknown>(
      `${this.procurementUrl}/procurement-orders`,
      { params }
    ).pipe(
      map((response) => this.toProcurementProductPage(response, pageNumber))
    );
  }

  private toProcurementProductPage(
    response: unknown,
    pageNumber: number
  ): ProcurementProductPage {
    if (Array.isArray(response)) {
      return {
        items: response as ProcurementProductDto[],
        pageNumber,
        hasMore: false
      };
    }

    if (!response || typeof response !== 'object') {
      throw new Error('Procurement API returned an invalid product page.');
    }

    const page = response as {
      items?: unknown;
      totalCount?: unknown;
    };
    if (!Array.isArray(page.items) || typeof page.totalCount !== 'number') {
      throw new Error('Procurement API returned an invalid product page.');
    }

    return {
      items: page.items as ProcurementProductDto[],
      pageNumber,
      hasMore: pageNumber * 50 < page.totalCount
    };
  }

  getOrders(pageNumber = 1, pageSize = 10, search = ''): Observable<OrdersPage> {
    let params = new HttpParams()
      .set('page', pageNumber)
      .set('pageSize', pageSize);
    if (search.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http.get<unknown>(
      `${getOrderApiBaseUrl()}/OrderManagement/fetch-orders`,
      { params }
    ).pipe(
      map((response) => this.toOrdersPage(response))
    );
  }

  getOrderById(orderId: string): Observable<Order> {
    return this.http.get<OrderDto>(
      `${this.orderUrl}/orders/${encodeURIComponent(orderId)}`
    ).pipe(map((order) => this.toOrder(order)));
  }

  createOrder(payload: CreateOrderPayload): Observable<unknown> {
    return this.http.post<unknown>(`${this.orderUrl}/orders`, payload);
  }

  updateOrder(orderId: string, payload: CreateOrderPayload): Observable<unknown> {
    return this.http.put<unknown>(
      `${this.orderUrl}/orders/${encodeURIComponent(orderId)}`,
      payload
    );
  }

  private toLookupList<T extends OrderStatus | OrderSource | PaymentType>(
    response: LookupDto[] | LookupDto,
    type: 'status' | 'source' | 'payment'
  ): T[] {
    const values = Array.isArray(response) ? response : [response];
    return values.map((value, index) => {
      const id = value?.id ?? value?._id;
      const name = type === 'status'
        ? value?.name ?? value?.statusName
        : type === 'source'
          ? value?.name ?? value?.sourceName
          : value?.name;

      if ((typeof id !== 'string' && typeof id !== 'number') || !name?.trim()) {
        throw new Error(`Order ${type} API returned an invalid item at index ${index + 1}.`);
      }

      return { id: String(id), name: name.trim() } as T;
    });
  }

  private toOptions(
    values: OptionDto[] | undefined,
    field: string
  ): Array<{ id: string; name: string }> {
    if (!Array.isArray(values)) {
      throw new Error(`Order options API returned an invalid ${field} list.`);
    }

    return values.map((option, index) => {
      const name = option?.name?.trim();
      const value = option?.value;
      if (!name || (typeof value !== 'string' && typeof value !== 'number')) {
        throw new Error(`Order options API returned an invalid ${field} at item ${index + 1}.`);
      }

      return { id: String(value), name };
    });
  }

  private toProductCodeOptions(values: OptionDto[] | undefined) {
    if (!Array.isArray(values)) {
      throw new Error('Order options API returned an invalid product code list.');
    }

    return values.map((option, index) => {
      const name = option?.name?.trim();
      const value = option?.value;
      const categoryName = option?.categoryName?.trim();
      const weight = Number(option?.weight);
      if (!name || typeof value !== 'string' || !value.trim() ||
        !categoryName || !Number.isFinite(weight) || weight <= 0) {
        throw new Error(`Order options API returned an invalid product code at item ${index + 1}.`);
      }

      return {
        name,
        value: value.trim(),
        weight,
        categoryName
      };
    });
  }

  private toOrdersPage(response: unknown): OrdersPage {
    if (Array.isArray(response)) {
      return {
        orders: response.map((order) => this.toOrder(order as OrderDto)),
        totalCount: response.length
      };
    }

    if (!response || typeof response !== 'object') {
      throw new Error('Order API returned an invalid orders page.');
    }

    const page = response as {
      orders?: unknown;
      items?: unknown;
      data?: unknown;
      totalCount?: unknown;
      count?: unknown;
    };
    const orderDtos = page.orders ?? page.items ?? page.data;
    if (!Array.isArray(orderDtos)) {
      throw new Error('Order API returned an invalid orders list.');
    }

    const totalCount = Number(page.totalCount ?? page.count ?? orderDtos.length);
    if (!Number.isFinite(totalCount) || totalCount < 0) {
      throw new Error('Order API returned an invalid total count.');
    }

    return {
      orders: orderDtos.map((order) => this.toOrder(order as OrderDto)),
      totalCount
    };
  }

  private toOrder(dto: OrderDto): Order {
    const orderId = dto.orderId ?? dto._id;
    if (!orderId) {
      throw new Error('Order API returned an order without an orderId.');
    }

    return {
      orderId,
      platformOrderId: dto.platformOrderId ?? dto.platformId ?? '',
      customerName: dto.customerName ?? dto.customer ?? '',
      phone: dto.phone ?? dto.phoneNumber ?? '',
      emailId: dto.emailId ?? dto.email ?? '',
      orderStatusId: dto.orderStatusId ?? '',
      orderStatusName: dto.orderStatusName ?? '',
      orderSourceId: dto.orderSourceId ?? '',
      orderSourceName: dto.orderSourceName ?? '',
      paymentTypeId: dto.paymentTypeId ?? '',
      paymentTypeName: dto.paymentTypeName ?? '',
      shipmentId: dto.shipmentId ?? '',
      items: (dto.items ?? []).map((item) => ({
        productCode: item.productCode ?? '',
        productName: item.productName ?? '',
        productHsn: item.productHsn ?? '',
        productWeight: Number(item.productWeight ?? 0),
        mrp: Number(item.mrp ?? 0),
        quantity: Number(item.quantity ?? 0),
        discountPercent: Number(item.discountPercent ?? 0),
        sellingPrice: Number(item.sellingPrice ?? 0),
        subTotal: Number(item.subTotal ?? 0)
      })),
      createdAt: dto.createdAt ?? ''
    };
  }
}
