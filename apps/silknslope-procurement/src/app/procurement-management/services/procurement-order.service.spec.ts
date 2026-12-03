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
    activeRequest.flush([sampleOrder]);
    pastRequest.flush([]);

    expect(activeOrders).toEqual([{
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
      delivery: 100,
      tax: 17,
      misc: 5,
      totalProcurementCost: 3542
    }]);
    expect(pastOrders).toEqual([]);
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
    request.flush([{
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
      Delivery: 100,
      Tax: 17,
      Misc: 5,
      CategoryName: 'Instant Coffee',
      ProcessName: 'Fridge Dried'
    }]);

    expect(orders).toEqual([jasmine.objectContaining({ price: 342 })]);
  });

  it('submits a new purchase order to the procurement orders endpoint', () => {
    const order = {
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
      orderDate: '2026-12-03',
      deliveryDate: '',
      price: 342,
      deliveryMiscCharge: 100,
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
      supplierName: 'Millatte',
      productCode: 'S&S-50FDA-100',
      categoryCode: 'SLP-001',
      CategoryName: 'Instant Coffee',
      processCode: 'S&SP-001',
      ProcessName: 'Fridge Dried',
      productWeight: 50,
      productQty: 10,
      invoiceNo: 'INV-123',
      status: 'In-Transit',
      orderDate: '2026-12-03',
      deliveryDate: '',
      price: 342,
      delivery: 100,
      tax: 17,
      misc: 5
    });
    request.flush(null);
  });

  it('updates a procurement order by its hidden ID using the API payload field names', () => {
    const payload = {
      invoiceNo: '',
      status: 'Invoiced',
      Price: 342,
      Delivery: 100,
      Tax: 17,
      Misc: 5,
      orderDate: '2026-12-03',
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
