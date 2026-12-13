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

  it('loads product details from the product master and procurement master', () => {
    let product: unknown;
    service.getProductByCode('FDA-100').subscribe((details) => {
      product = details;
    });

    const productRequest = httpTestingController.expectOne(
      'http://localhost:5007/api/ProductMaster/FDA-100'
    );
    const procurementRequest = httpTestingController.expectOne((candidate) =>
      candidate.url === 'http://localhost:5007/api/ProcurementMaster/procurement-orders' &&
      candidate.params.get('currentState') === 'active' &&
      candidate.params.get('pageNumber') === '1' &&
      candidate.params.get('pageSize') === '50'
    );

    productRequest.flush([{
      productCode: 'FDA-100',
      productName: 'Classic Linen Shirt',
      HSNCode: '620520',
      productWeight: 250
    }]);
    procurementRequest.flush({
      items: [{ productCode: 'FDA-100', Price: 1200 }],
      totalCount: 1
    });

    expect(product).toEqual({
      code: 'FDA-100',
      name: 'Classic Linen Shirt',
      productHsn: '620520',
      productWeight: 250,
      price: 1200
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
      'http://localhost:5146/api/OrderMaster/orders/order-1'
    );
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(payload);
    request.flush({});
  });
});
