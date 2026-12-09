import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddProductComponent } from './add-product.component';

describe('AddProductComponent', () => {
  let fixture: ComponentFixture<AddProductComponent>;
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AddProductComponent],
      imports: [CommonModule],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(AddProductComponent);
    httpTestingController = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('loads product codes and populates product details when a code is selected', () => {
    const productCodesRequest = httpTestingController.expectOne(
      'http://localhost:5007/api/ProductMaster/procurement/products'
    );
    productCodesRequest.flush([{ productCode: 'FDA-100' }]);
    fixture.detectChanges();

    fixture.componentInstance.selectProductCode('FDA-100');
    const productDetailsRequest = httpTestingController.expectOne(
      'http://localhost:5007/api/ProductMaster/FDA-100'
    );
    const activeOrdersRequest = httpTestingController.expectOne((request) =>
      request.url === 'http://localhost:5296/api/ProcurementMaster/procurement-orders' &&
      request.params.get('currentState') === 'active' &&
      request.params.get('pageNumber') === '1' &&
      request.params.get('pageSize') === '50'
    );
    productDetailsRequest.flush([{
      productCode: 'FDA-100',
      productName: 'Silk & Slope Gold',
      HSNCode: 'HSN-100',
      productWeight: 50,
      processCode: 'PROC-001',
      ProcessName: 'Fridge Dried',
      categoryCode: 'CAT-001',
      CategoryName: 'Instant Coffee'
    }]);
    expect(fixture.componentInstance.selectedProduct).toBeNull();

    activeOrdersRequest.flush({
      items: [
        { productCode: 'FDA-100', productQty: 7, status: 'Delivered', statusCode: 4 },
        { productCode: 'FDA-100', productQty: 20, status: 'In-Transit', statusCode: 2 },
        { productCode: 'FDA-100', productQty: 30, status: 'Delivered', statusCode: 3 },
        { productCode: 'OTHER-100', productQty: 99, status: 'Delivered', statusCode: 4 },
        { productCode: 'FDA-100', productQty: 5, status: 'Delivered', statusCode: 4 }
      ],
      totalCount: 5
    });
    fixture.detectChanges();

    const inputValue = (selector: string): string =>
      (fixture.nativeElement.querySelector(selector) as HTMLInputElement).value;

    expect(inputValue('#productName')).toBe('Silk & Slope Gold');
    expect(inputValue('#process')).toBe('Fridge Dried');
    expect(inputValue('#productCategory')).toBe('Instant Coffee');
    expect(inputValue('#productWeight')).toBe('50');
    expect(inputValue('#newArrival')).toBe('12');
    expect(fixture.nativeElement.querySelector('label[for="newArrival"]').textContent).toContain('New Arrival');

    const newArrivalInput = fixture.nativeElement.querySelector('#newArrival') as HTMLInputElement;
    newArrivalInput.value = '15';
    newArrivalInput.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.newArrivalQuantity).toBe(15);
  });
});
