import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ProductMasterService } from './product-master.service';

describe('ProductMasterService', () => {
  let service: ProductMasterService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ProductMasterService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(ProductMasterService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('fetches product codes from the product master response', () => {
    let productCodes: string[] | undefined;
    service.getAllProductCodesAndNames().subscribe((codes) => {
      productCodes = codes;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:5007/api/ProductMaster/procurement/products'
    );
    expect(request.request.method).toBe('GET');
    request.flush([{ productCode: 'FDA-100' }, { productCode: 'EGA-70' }]);

    expect(productCodes).toEqual(['FDA-100', 'EGA-70']);
  });

  it('accepts a single product code object response', () => {
    let productCodes: string[] | undefined;
    service.getAllProductCodesAndNames().subscribe((codes) => {
      productCodes = codes;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:5007/api/ProductMaster/procurement/products'
    );
    request.flush({ productCode: 'S&S-50FDA-100' });

    expect(productCodes).toEqual(['S&S-50FDA-100']);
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

  it('fetches product details by code and maps related fields', () => {
    let product: unknown;
    service.getProductByCode('FDA-100').subscribe((details) => {
      product = details;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:5007/api/ProductMaster/FDA-100'
    );
    expect(request.request.method).toBe('GET');
    request.flush([{
      processCode: 'S&SP-001',
      ProcessName: 'Fridge Dried',
      categoryCode: 'SLP-001',
      CategoryName: 'Instant Coffee',
      productCode: 'S&S-50FDA-100',
      productName: 'A',
      HSNCode: 'HSN-100',
      productWeight: 50
    }]);

    expect(product).toEqual({
      code: 'S&S-50FDA-100',
      name: 'A',
      productHsn: 'HSN-100',
      productWeight: 50,
      processCode: 'S&SP-001',
      processName: 'Fridge Dried',
      categoryCode: 'SLP-001',
      categoryName: 'Instant Coffee'
    });
  });
});
