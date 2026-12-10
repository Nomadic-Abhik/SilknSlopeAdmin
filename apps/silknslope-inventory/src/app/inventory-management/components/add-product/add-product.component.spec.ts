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
      request.url === 'http://localhost:5007/api/ProcurementMaster/procurement-orders' &&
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
        { productCode: 'FDA-100', productQty: 5, status: 'Delivered', statusCode: 4 },
        { productCode: 'FDA-100', productQty: 100, status: 'Delivered' }
      ],
      totalCount: 6
    });
    fixture.detectChanges();

    const inputValue = (selector: string): string =>
      (fixture.nativeElement.querySelector(selector) as HTMLInputElement).value;

    expect(inputValue('#productName')).toBe('Silk & Slope Gold');
    expect(inputValue('#process')).toBe('Fridge Dried');
    expect(inputValue('#productCategory')).toBe('Instant Coffee');
    expect(inputValue('#productWeight')).toBe('50');
    expect(inputValue('#newArrival')).toBe('112');
    expect(inputValue('#currentlyProcessing')).toBe('0');
    expect(inputValue('#remaining')).toBe('112');
    expect(fixture.nativeElement.querySelector('label[for="newArrival"]').textContent).toContain('New Arrival');
    expect(fixture.nativeElement.querySelector('label[for="remaining"]').textContent).toContain('Remaining');

    const newArrivalInput = fixture.nativeElement.querySelector('#newArrival') as HTMLInputElement;
    expect(newArrivalInput.readOnly).toBeTrue();
    expect((fixture.nativeElement.querySelector('#remaining') as HTMLInputElement).readOnly).toBeTrue();

    const currentlyProcessingInput = fixture.nativeElement.querySelector('#currentlyProcessing') as HTMLInputElement;
    currentlyProcessingInput.value = '15';
    currentlyProcessingInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.componentInstance.currentlyProcessingQuantity).toBe(15);
    expect(inputValue('#remaining')).toBe('97');

    currentlyProcessingInput.value = '112';
    currentlyProcessingInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(inputValue('#remaining')).toBe('0');
    expect((fixture.nativeElement.querySelector('.save-button') as HTMLButtonElement).disabled).toBeTrue();
  });

  it('creates an inventory record with the stock register payload', () => {
    httpTestingController.expectOne(
      'http://localhost:5007/api/ProductMaster/procurement/products'
    ).flush([{ productCode: 'FDA-100' }]);
    fixture.detectChanges();

    fixture.componentInstance.selectProductCode('FDA-100');
    httpTestingController.expectOne(
      'http://localhost:5007/api/ProductMaster/FDA-100'
    ).flush([{
      productCode: 'FDA-100',
      productName: 'Silk & Slope Gold',
      HSNCode: 'HSN-100',
      productWeight: 50,
      processCode: 'PROC-001',
      ProcessName: 'Fridge Dried',
      categoryCode: 'CAT-001',
      CategoryName: 'Instant Coffee'
    }]);

    const activeOrdersRequest = httpTestingController.expectOne((request) =>
      request.url === 'http://localhost:5007/api/ProcurementMaster/procurement-orders'
    );
    activeOrdersRequest.flush({
      items: [{ productCode: 'FDA-100', productQty: 112, status: 'Delivered', statusCode: 4, inventoryRef: 81326 }],
      totalCount: 1
    });

    fixture.componentInstance.mrp = 250;
    fixture.componentInstance.batchNumber = 'BATCH-001';
    fixture.componentInstance.currentlyProcessingQuantity = 15;
    fixture.componentInstance.addInventory();

    const request = httpTestingController.expectOne(
      (httpRequest) => httpRequest.method === 'POST' &&
        httpRequest.url === 'http://localhost:5007/api/InventoryMaster'
    );
    expect(request.request.body).toEqual({
      productCode: 'FDA-100',
      inventoryRef: 81326,
      mrp: 250,
      batchNumber: 'BATCH-001',
      currentlyProcessing: 15,
      remaining: 97
    });
    request.flush({});
    fixture.detectChanges();

    expect(fixture.componentInstance.saveSuccess).toBe('Inventory added successfully.');
    expect(fixture.componentInstance.selectedProductCode).toBe('');
  });
});
