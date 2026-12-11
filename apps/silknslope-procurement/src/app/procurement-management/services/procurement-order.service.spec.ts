import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ProcurementOrderService } from './procurement-order.service';

describe('ProcurementOrderService', () => {
  let service: ProcurementOrderService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ProcurementOrderService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(ProcurementOrderService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('fetches procurement statuses from the Product Master API', () => {
    let statuses: string[] | undefined;
    service.getProcurementStatuses().subscribe((result) => {
      statuses = result;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:5007/api/ProcurementMaster/procurement-status'
    );
    expect(request.request.method).toBe('GET');
    request.flush({ status: 'Order Placed' });

    expect(statuses).toEqual(['Order Placed']);
  });

  it('fetches active and past procurement orders with the requested state', () => {
    let activeOrders: unknown;
    let pastOrders: unknown;

    service.getProcurementOrders('active').subscribe((orders) => {
      activeOrders = orders;
    });
    service.getProcurementOrders('past').subscribe((orders) => {
      pastOrders = orders;
    });

    const activeRequest = httpTestingController.expectOne((request) =>
      request.url === 'http://localhost:5007/api/ProcurementMaster/procurement-orders' &&
      request.params.get('currentState') === 'active'
    );
    const pastRequest = httpTestingController.expectOne((request) =>
      request.url === 'http://localhost:5007/api/ProcurementMaster/procurement-orders' &&
      request.params.get('currentState') === 'past'
    );

    expect(activeRequest.request.method).toBe('GET');
    expect(pastRequest.request.method).toBe('GET');

    const sampleOrder = {
      _id: { $oid: '6b0e70db6284cc4e7cb55dc3' },
      supplierName: 'Millatte',
      productCode: 'S&S-50FDA-100',
      categoryCode: 'SLP-001',
      processCode: 'S&SP-001',
      productWeight: 50,
      productQty: 10,
      invoiceNo: 'Sublf2345',
      status: 'Accounted & Closed',
      orderDate: '2026-12-03',
      deliveryDate: '2026-12-10',
      Price: 342,
      Delivery: 100,
      Tax: 17,
      Misc: 5,
      CategoryName: 'Instant Coffee',
      ProcessName: 'Fridge Dried'
    };
    activeRequest.flush({ items: [sampleOrder], totalCount: 1 });
    pastRequest.flush({ items: [], totalCount: 0 });

    expect(activeRequest.request.params.get('pageNumber')).toBe('1');
    expect(activeRequest.request.params.get('pageSize')).toBe('10');
    expect(activeOrders).toEqual({
      orders: [{
        orderId: '6b0e70db6284cc4e7cb55dc3',
        persisted: true,
        supplierName: 'Millatte',
        productCode: 'S&S-50FDA-100',
        categoryCode: 'SLP-001',
        categoryName: 'Instant Coffee',
        processCode: 'S&SP-001',
        processName: 'Fridge Dried',
        productWeight: 50,
        productQty: 10,
        invoiceNo: 'Sublf2345',
        status: 'Accounted & Closed',
        orderDate: '2026-12-03',
        deliveryDate: '2026-12-10',
        price: 342,
        deliveryCharge: 100,
        tax: 17,
        misc: 5,
        totalProcurementCost: 3542
      }],
      totalCount: 1
    });
    expect(pastOrders).toEqual({ orders: [], totalCount: 0 });
  });

  it('maps ISO and Mongo delivery dates for update binding', () => {
    let response: unknown;
    service.getProcurementOrders('active').subscribe((page) => {
      response = page;
    });

    const request = httpTestingController.expectOne((httpRequest) =>
      httpRequest.url === 'http://localhost:5007/api/ProcurementMaster/procurement-orders' &&
      httpRequest.params.get('currentState') === 'active'
    );
    request.flush({
      _id: { $oid: '6b0e710a6284cc4e7cb55dc6' },
      supplierName: 'Millatte',
      productCode: 'S&S-100FDA-100',
      categoryCode: 'SLP-001',
      CategoryName: 'Instant Coffee',
      processCode: 'S&SP-001',
      ProcessName: 'Fridge Dried',
      productWeight: 100,
      productQty: 10,
      invoiceNo: '',
      status: 'Stock Updated',
      orderDate: '2026-12-01T00:00:00.000Z',
      deliveryDate: { $date: '2026-12-10T00:00:00.000Z' },
      price: 440,
      deliveryCharge: 100,
      tax: 22,
      misc: 5
    });

    expect((response as { orders: Array<{ deliveryDate: string }> }).orders[0].deliveryDate)
      .toBe('2026-12-10');
  });

  it('maps a single procurement order returned without a page wrapper', () => {
    let response: unknown;
    service.getProcurementOrders('active').subscribe((page) => {
      response = page;
    });

    const request = httpTestingController.expectOne((httpRequest) =>
      httpRequest.url === 'http://localhost:5007/api/ProcurementMaster/procurement-orders' &&
      httpRequest.params.get('currentState') === 'active'
    );
    request.flush({
      _id: { $oid: '6b0e710a6284cc4e7cb55dc5' },
      supplierName: 'Millatte',
      productCode: 'S&S-100FDA-100',
      categoryCode: 'SLP-001',
      processCode: 'S&SP-001',
      productWeight: 100,
      productQty: 10,
      invoiceNo: '',
      status: 'Order Placed',
      price: 440,
      deliveryCharge: 100,
      tax: 22,
      misc: 5,
      orderDate: '',
      deliveryDate: '',
      CategoryName: 'Instant Coffee',
      ProcessName: 'Fridge Dried',
      StatusName: 'Order Placed'
    });

    expect(response).toEqual({
      orders: [jasmine.objectContaining({
        orderId: '6b0e710a6284cc4e7cb55dc5',
        supplierName: 'Millatte',
        productCode: 'S&S-100FDA-100',
        status: 'Order Placed',
        price: 440,
        totalProcurementCost: 4527
      })],
      totalCount: 1
    });
  });

  it('maps price from a camel-cased API field', () => {
    let orders: unknown;
    service.getProcurementOrders('active').subscribe((result) => {
      orders = result;
    });

    const request = httpTestingController.expectOne((httpRequest) =>
      httpRequest.url === 'http://localhost:5007/api/ProcurementMaster/procurement-orders' &&
      httpRequest.params.get('currentState') === 'active'
    );
    request.flush({ items: [{
      _id: '6b0e70db6284cc4e7cb55dc3',
      supplierName: 'Millatte',
      productCode: 'S&S-50FDA-100',
      categoryCode: 'SLP-001',
      processCode: 'S&SP-001',
      productWeight: 50,
      productQty: 10,
      invoiceNo: '',
      status: 'In-Transit',
      orderDate: '2026-12-03',
      deliveryDate: '',
      price: '342',
      DeliveryCharge: 100.105,
      Tax: 17,
      Misc: 5,
      CategoryName: 'Instant Coffee',
      ProcessName: 'Fridge Dried'
    }], totalCount: 1 });

    expect(orders).toEqual({
      orders: [jasmine.objectContaining({ price: 342, totalProcurementCost: 3542.11 })],
      totalCount: 1
    });
  });

  it('requests the selected server page and page size', () => {
    let response: unknown;
    service.getProcurementOrders('past', 3, 20).subscribe((page) => {
      response = page;
    });

    const request = httpTestingController.expectOne((httpRequest) =>
      httpRequest.url === 'http://localhost:5007/api/ProcurementMaster/procurement-orders' &&
      httpRequest.params.get('currentState') === 'past' &&
      httpRequest.params.get('pageNumber') === '3' &&
      httpRequest.params.get('pageSize') === '20'
    );
    request.flush({ items: [], totalCount: 42 });

    expect(response).toEqual({ orders: [], totalCount: 42 });
  });

  it('submits a new purchase order to the procurement orders endpoint', () => {
    const order = {
      inventoryRef: 81326,
      supplier: 'Millatte',
      process: 'S&SP-001',
      processName: 'Fridge Dried',
      productCode: 'S&S-50FDA-100',
      productName: 'High & Crest',
      productHsn: 'HSN-100',
      productCategory: 'SLP-001',
      categoryName: 'Instant Coffee',
      invoiceNo: 'INV-123',
      productWeight: 50,
      quantity: 10,
      status: 'In-Transit',
      orderDate: '2026-12-08',
      deliveryDate: '',
      price: 342,
      deliveryCharge: 100,
      totalTax: 17,
      miscCharge: 5,
      totalProcurementCost: 3542
    };
    service.createProcurementOrder(order).subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:5007/api/ProcurementMaster/procurement-orders'
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      inventoryRef: 81326,
      supplierName: 'Millatte',
      productCode: 'S&S-50FDA-100',
      categoryCode: 'SLP-001',
      processCode: 'S&SP-001',
      productWeight: 50,
      productQty: 10,
      invoiceNo: 'INV-123',
      status: 'In-Transit',
      orderDate: '2026-12-08',
      deliveryDate: '',
      price: 342,
      deliveryCharge: 100,
      tax: 17,
      misc: 5
    });
    request.flush(null);
  });

  it('updates a procurement order by its hidden ID using the API payload field names', () => {
    const payload = {
      invoiceNo: '',
      status: 'Invoiced',
      price: 342,
      deliveryCharge: 100,
      tax: 17,
      misc: 5,
      deliveryDate: '2026-12-10',
      productQty: 10
    };

    service.updateProcurementOrder('6b0e70db6284cc4e7cb55dc3', payload).subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:5007/api/ProcurementMaster/6b0e70db6284cc4e7cb55dc3'
    );
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(payload);
    request.flush(null);
  });
});
