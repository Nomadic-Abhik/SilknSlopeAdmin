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

  it('fetches product codes and maps PascalCase and camelCase responses', () => {
    let productCodes: string[] | undefined;
    service.getAllProductCodesAndNames().subscribe((codes) => {
      productCodes = codes;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:5220/api/ProductMaster/procurement/products'
    );
    expect(request.request.method).toBe('GET');
    request.flush([
      { ProductCode: 'FDA-100' },
      { productCode: 'EGA-70' }
    ]);

    expect(productCodes).toEqual(['FDA-100', 'EGA-70']);
  });
});
