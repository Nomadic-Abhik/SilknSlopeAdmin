import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  CreateOrderPayload,
  InventoryOption,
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
  couponCode?: string;
  items?: Array<{
    productCode?: string;
    productName?: string;
    productHsn?: string;
    productWeight?: number | string;
    batchNumber?: string;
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

  constructor(private readonly http: HttpClient) {}

  getInventoryOptions(productCode: string): Observable<InventoryOption[]> {
    let params = new HttpParams().set('productCode', productCode);
    return this.http.get<unknown>(
      `${getOrderApiBaseUrl()}/OrderManagement/fetch-inventory-options`,
      { params }
    ).pipe(
      map((response) => this.toInventoryOptions(response))
    );
  }

  getCouponDiscount(couponCode: string): Observable<number> {
    const params = new HttpParams().set('couponCode', couponCode);
    return this.http.get<unknown>(
      `${getOrderApiBaseUrl()}/OrderManagement/fetch-coupon-discount`,
      { params }
    ).pipe(
      map((response) => this.toCouponDiscount(response))
    );
  }

  getCurrentDiscount(productCode: string): Observable<number> {
    const params = new HttpParams().set('productCode', productCode);
    return this.http.get<unknown>(
      `${getOrderApiBaseUrl()}/OrderManagement/fetch-current-discount`,
      { params }
    ).pipe(
      map((response) => this.toCurrentDiscount(response, productCode))
    );
  }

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
    return this.http.get<ProductDto[] | ProductDto>(
      `${this.productUrl}/${encodeURIComponent(productCode)}`
    ).pipe(
      map((productResponse) => {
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
          price: 0
        };
      })
    );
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
      `${getOrderApiBaseUrl()}/OrderManagement/fetch-order/${encodeURIComponent(orderId)}`
    ).pipe(map((order) => this.toOrder(order)));
  }

  createOrder(payload: CreateOrderPayload): Observable<unknown> {
    return this.http.post<unknown>(
      `${getOrderApiBaseUrl()}/OrderManagement/add-order`,
      payload
    );
  }

  updateOrder(orderId: string, payload: CreateOrderPayload): Observable<unknown> {
    return this.http.put<unknown>(
      `${getOrderApiBaseUrl()}/OrderManagement/edit-order/${encodeURIComponent(orderId)}`,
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

  private toInventoryOptions(response: unknown): InventoryOption[] {
    if (!Array.isArray(response)) {
      throw new Error('Inventory options API returned an invalid response.');
    }

    return response.map((option, index) => {
      if (!option || typeof option !== 'object') {
        throw new Error(`Inventory options API returned an invalid item at index ${index + 1}.`);
      }

      const value = option as { batchNumber?: unknown; mrp?: unknown };
      const batchNumber = typeof value.batchNumber === 'string' ? value.batchNumber.trim() : '';
      const mrp = Number(value.mrp);
      if (!batchNumber || !Number.isFinite(mrp) || mrp < 0) {
        throw new Error(`Inventory options API returned an invalid item at index ${index + 1}.`);
      }

      return { batchNumber, mrp };
    });
  }

  private toCouponDiscount(response: unknown): number {
    const value = typeof response === 'object' && response !== null
      ? response as {
          discount?: unknown;
          discountPercent?: unknown;
          couponDiscount?: unknown;
        }
      : null;
    const discount = value
      ? value.discountPercent ?? value.discount ?? value.couponDiscount
      : response;
    const parsedDiscount = Number(discount);

    if (!Number.isFinite(parsedDiscount) || parsedDiscount < 0 || parsedDiscount > 100) {
      throw new Error('Coupon discount API returned an invalid discount.');
    }

    return parsedDiscount;
  }

  private toCurrentDiscount(response: unknown, productCode: string): number {
    if (typeof response !== 'object' || response === null || Array.isArray(response)) {
      throw new Error('Current discount API returned an invalid response.');
    }

    const value = response as { product_code?: unknown; discount?: unknown };
    if (typeof value.product_code !== 'string' || value.product_code.trim() !== productCode) {
      throw new Error('Current discount API returned a discount for an unexpected product.');
    }

    const discount = Number(value.discount);
    if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
      throw new Error('Current discount API returned an invalid discount.');
    }

    return discount;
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
      couponCode: dto.couponCode?.trim() ?? '',
      items: (dto.items ?? []).map((item) => ({
        productCode: item.productCode ?? '',
        productName: item.productName ?? '',
        productHsn: item.productHsn ?? '',
        productWeight: Number(item.productWeight ?? 0),
        batchNumber: item.batchNumber ?? '',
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
