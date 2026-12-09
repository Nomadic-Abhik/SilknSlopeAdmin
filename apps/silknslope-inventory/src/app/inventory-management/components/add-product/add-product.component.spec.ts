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
    fixture.detectChanges();

    const inputValue = (selector: string): string =>
      (fixture.nativeElement.querySelector(selector) as HTMLInputElement).value;

    expect(inputValue('#productName')).toBe('Silk & Slope Gold');
    expect(inputValue('#process')).toBe('Fridge Dried');
    expect(inputValue('#productCategory')).toBe('Instant Coffee');
    expect(inputValue('#productWeight')).toBe('50');
  });
});
