import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import {
  ActiveProcurementOrder,
  ActiveProcurementOrderService
} from './active-procurement-order.service';

describe('ActiveProcurementOrderService', () => {
  let service: ActiveProcurementOrderService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(ActiveProcurementOrderService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTestingController.verify());

  it('fetches all pages of active procurement orders', () => {
    let activeOrders: ActiveProcurementOrder[] = [];
    service.getActiveProcurementOrders().subscribe((orders) => activeOrders = orders);

    const firstPageRequest = httpTestingController.expectOne((request) =>
      request.url === 'http://localhost:5007/api/ProcurementMaster/procurement-orders' &&
      request.params.get('currentState') === 'active' &&
      request.params.get('pageNumber') === '1' &&
      request.params.get('pageSize') === '50'
    );
    firstPageRequest.flush({
      items: Array.from({ length: 50 }, (_, index) => ({
        productCode: `PRODUCT-${index}`,
        productQty: 1,
        status: index === 0 ? 'Delivered' : 'In-Transit',
        statusCode: index === 0 ? 4 : 2,
        inventoryRef: index === 0 ? 81326 : null
      })),
      totalCount: 51
    });

    const secondPageRequest = httpTestingController.expectOne((request) =>
      request.url === 'http://localhost:5007/api/ProcurementMaster/procurement-orders' &&
      request.params.get('currentState') === 'active' &&
      request.params.get('pageNumber') === '2' &&
      request.params.get('pageSize') === '50'
    );
    secondPageRequest.flush({
      items: [{ productCode: 'PRODUCT-50', productQty: 5, status: 'Delivered', statusCode: 4, inventoryRef: 81327 }],
      totalCount: 51
    });

    expect(activeOrders.length).toBe(51);
    expect(activeOrders[0]).toEqual({
      productCode: 'PRODUCT-0',
      productQty: 1,
      status: 'Delivered',
      statusCode: 4,
      inventoryRef: 81326
    });
    expect(activeOrders[50]).toEqual({
      productCode: 'PRODUCT-50',
      productQty: 5,
      status: 'Delivered',
      statusCode: 4,
      inventoryRef: 81327
    });
  });
});
