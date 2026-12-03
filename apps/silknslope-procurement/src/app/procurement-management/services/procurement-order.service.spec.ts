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
      'http://localhost:5007/api/ProductMaster/procurement-status'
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
      batchNumber: '',
      batchEntryDate: '',
      invoiceNo: 'Sublf2345',
      status: 'Accounted & Closed',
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
      batchNumber: '',
      batchEntryDate: '',
      invoiceNo: 'Sublf2345',
      status: 'Accounted & Closed',
      price: 342,
      delivery: 100,
      tax: 17,
      misc: 5,
      totalProcurementCost: 3542
    }]);
    expect(pastOrders).toEqual([]);
  });

  it('updates a procurement order by its hidden ID using the API payload field names', () => {
    const payload = {
      invoiceNo: '',
      status: 'Invoiced',
      Price: 342,
      Delivery: 100,
      Tax: 17,
      Misc: 5,
      batchNumber: '',
      batchEntryDate: '',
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
