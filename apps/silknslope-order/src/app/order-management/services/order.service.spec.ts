import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CreateOrderPayload } from '../models/order.model';
import { OrderService } from './order.service';

describe('OrderService', () => {
  let service: OrderService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        OrderService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(OrderService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('loads static manual-order options from the order management endpoint', () => {
    let options: unknown;
    service.getOrderOptions().subscribe((result) => {
      options = result;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:5146/api/OrderManagement/fetch-order-options'
    );
    expect(request.request.method).toBe('GET');
    request.flush({
      orderStatuses: [{ name: 'Order Placed', value: '1' }],
      orderSources: [{ name: 'Manual Order', value: '3' }],
      paymentTypes: [{ name: 'Upi', value: '1' }],
      productCodes: [{
        name: 'High & Crest',
        value: 'S&S-100FDA-50',
        weight: 50,
        categoryName: 'Instant Coffee'
      }]
    });

    expect(options).toEqual({
      orderStatuses: [{ id: '1', name: 'Order Placed' }],
      orderSources: [{ id: '3', name: 'Manual Order' }],
      paymentTypes: [{ id: '1', name: 'Upi' }],
      productCodes: [{
        name: 'High & Crest',
        value: 'S&S-100FDA-50',
        weight: 50,
        categoryName: 'Instant Coffee'
      }]
    });
  });

  it('requests a server-side page with search', () => {
    service.getOrders(3, 20, 'Northstar').subscribe();

    const request = httpTestingController.expectOne((candidate) =>
      candidate.url === 'http://localhost:5146/api/OrderManagement/fetch-orders' &&
      candidate.params.get('page') === '3' &&
      candidate.params.get('pageSize') === '20' &&
      candidate.params.get('search') === 'Northstar'
    );
    expect(request.request.method).toBe('GET');
    request.flush({ orders: [], totalCount: 0 });
  });

  it('fetches an order by ID from the order management endpoint', () => {
    let order: unknown;
    service.getOrderById('1320260003').subscribe((result) => {
      order = result;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:5146/api/OrderManagement/fetch-order/1320260003'
    );
    expect(request.request.method).toBe('GET');
    request.flush({
      orderId: '1320260003',
      platformOrderId: 'PLATFORM-001',
      customerName: 'Northstar Retail',
      phone: '+91 98765 43210',
      emailId: 'orders@northstar.test',
      orderStatusId: '1',
      orderStatusName: 'Order Placed',
      orderSourceId: '3',
      orderSourceName: 'Manual Order',
      paymentTypeId: '1',
      paymentTypeName: 'Upi',
      shipmentId: '',
      items: []
    });

    expect(order).toEqual(jasmine.objectContaining({
      orderId: '1320260003',
      customerName: 'Northstar Retail',
      platformOrderId: 'PLATFORM-001'
    }));
  });

  it('loads inventory batch options for a product code', () => {
    let options: unknown;
    service.getInventoryOptions('S&S-100FDA-50').subscribe((result) => {
      options = result;
    });

    const request = httpTestingController.expectOne((candidate) =>
      candidate.url === 'http://localhost:5146/api/OrderManagement/fetch-inventory-options' &&
      candidate.params.get('productCode') === 'S&S-100FDA-50'
    );
    expect(request.request.method).toBe('GET');
    request.flush([
      { batchNumber: 'QWERTY', mrp: 987 },
      { batchNumber: 'Qwerty1', mrp: 234 }
    ]);

    expect(options).toEqual([
      { batchNumber: 'QWERTY', mrp: 987 },
      { batchNumber: 'Qwerty1', mrp: 234 }
    ]);
  });

  it('fetches a coupon discount by coupon code', () => {
    let discount: number | undefined;
    service.getCouponDiscount('SAVE10').subscribe((result) => {
      discount = result;
    });

    const request = httpTestingController.expectOne((candidate) =>
      candidate.url === 'http://localhost:5146/api/OrderManagement/fetch-coupon-discount' &&
      candidate.params.get('couponCode') === 'SAVE10'
    );
    expect(request.request.method).toBe('GET');
    request.flush({ discountPercent: 10 });

    expect(discount).toBe(10);
  });

  it('fetches the current product discount by product code', () => {
    let discount: number | undefined;
    service.getCurrentDiscount('S&S-100FDA-100').subscribe((result) => {
      discount = result;
    });

    const request = httpTestingController.expectOne((candidate) =>
      candidate.url === 'http://localhost:5146/api/OrderManagement/fetch-current-discount' &&
      candidate.params.get('productCode') === 'S&S-100FDA-100'
    );
    expect(request.request.method).toBe('GET');
    request.flush({
      _id: { $oid: '6b2795145b4da2218186ea64' },
      product_code: 'S&S-100FDA-100',
      discount: 12
    });

    expect(discount).toBe(12);
  });

  it('loads product details from the product master response', () => {
    let product: unknown;
    service.getProductByCode('FDA-100').subscribe((details) => {
      product = details;
    });

    const productRequest = httpTestingController.expectOne(
      'http://localhost:5007/api/ProductMaster/FDA-100'
    );
    productRequest.flush({
      productCode: 'FDA-100',
      productName: 'Classic Linen Shirt',
      HSNCode: '620520',
      productWeight: 250
    });

    expect(product).toEqual({
      code: 'FDA-100',
      name: 'Classic Linen Shirt',
      productHsn: '620520',
      productWeight: 250,
      price: 0
    });
  });

  it('updates an order through its order ID', () => {
    const payload: CreateOrderPayload = {
      customerName: 'Northstar Retail',
      phone: '+91 98765 43210',
      emailId: 'orders@northstar.test',
      orderStatusId: '1',
      orderSourceId: '2',
      paymentTypeId: '3',
      shipmentId: 'SHIP-001',
      platformOrderId: 'PLATFORM-001',
      totalPrice: 2160,
      tax: 108,
      total: 2268,
      items: []
    };

    service.updateOrder('order-1', payload).subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:5146/api/OrderManagement/edit-order/order-1'
    );
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(payload);
    request.flush({});
  });

  it('creates an order through the order management add endpoint', () => {
    const payload: CreateOrderPayload = {
      customerName: 'Northstar Retail',
      phone: '+91 98765 43210',
      emailId: 'orders@northstar.test',
      orderStatusId: '1',
      orderSourceId: '2',
      paymentTypeId: '3',
      shipmentId: '',
      platformOrderId: '',
      totalPrice: 2160,
      tax: 108,
      total: 2268,
      items: []
    };

    service.createOrder(payload).subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:5146/api/OrderManagement/add-order'
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);
    request.flush({});
  });
});
