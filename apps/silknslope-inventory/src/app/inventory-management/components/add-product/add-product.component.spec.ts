import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CurrentInventoryRecord } from '../../inventory.models';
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
    const activeInventoryRequest = httpTestingController.expectOne((request) =>
      request.method === 'POST' &&
      request.url === 'http://localhost:5296/api/InventoryMaster/inventory-list' &&
      request.body.productCode === 'FDA-100' &&
      request.body.currentState === 'active'
    );
    const pastInventoryRequest = httpTestingController.expectOne((request) =>
      request.method === 'POST' &&
      request.url === 'http://localhost:5296/api/InventoryMaster/inventory-list' &&
      request.body.productCode === 'FDA-100' &&
      request.body.currentState === 'past'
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
        { productCode: 'FDA-100', productQty: 7, status: 'Delivered', statusCode: 4, inventoryRef: 81326 },
        { productCode: 'FDA-100', productQty: 20, status: 'In-Transit', statusCode: 2 },
        { productCode: 'FDA-100', productQty: 30, status: 'Delivered', statusCode: 3 },
        { productCode: 'OTHER-100', productQty: 99, status: 'Delivered', statusCode: 4 },
        { productCode: 'FDA-100', productQty: 5, status: 'Delivered', statusCode: 4 },
        { productCode: 'FDA-100', productQty: 100, status: 'Delivered' }
      ],
      totalCount: 6
    });
    activeInventoryRequest.flush([
      createCurrentInventoryRecord('OTHER-100', 81326, 8),
      createCurrentInventoryRecord('FDA-100', 99999, 5),
      createCurrentInventoryRecord('FDA-100', 81326, 59),
      createCurrentInventoryRecord('FDA-100', 81326, 7)
    ]);
    pastInventoryRequest.flush([]);
    fixture.detectChanges();

    const batchNumberInput = fixture.nativeElement.querySelector('#batchNumber') as HTMLInputElement;
    batchNumberInput.value = 'BATCH-001';
    batchNumberInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const inputValue = (selector: string): string =>
      (fixture.nativeElement.querySelector(selector) as HTMLInputElement).value;

    expect(inputValue('#productName')).toBe('Silk & Slope Gold');
    expect(inputValue('#process')).toBe('Fridge Dried');
    expect(inputValue('#productCategory')).toBe('Instant Coffee');
    expect(inputValue('#productWeight')).toBe('50');
    expect(inputValue('#newArrival')).toBe('112');
    expect(inputValue('#currentlyProcessing')).toBe('0');
    expect(inputValue('#processed')).toBe('66');
    expect(inputValue('#remaining')).toBe('46');
    expect(fixture.nativeElement.querySelector('label[for="newArrival"]').textContent).toContain('New Arrival');
    expect(fixture.nativeElement.querySelector('label[for="remaining"]').textContent).toContain('Remaining');

    const newArrivalInput = fixture.nativeElement.querySelector('#newArrival') as HTMLInputElement;
    expect(newArrivalInput.readOnly).toBeTrue();
    expect((fixture.nativeElement.querySelector('#remaining') as HTMLInputElement).readOnly).toBeTrue();
    expect((fixture.nativeElement.querySelector('#processed') as HTMLInputElement).readOnly).toBeTrue();
    expect(fixture.nativeElement.querySelector('label[for="currentlyProcessing"]').textContent).toContain('Processing');

    const currentlyProcessingInput = fixture.nativeElement.querySelector('#currentlyProcessing') as HTMLInputElement;
    currentlyProcessingInput.value = '15';
    currentlyProcessingInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.componentInstance.currentlyProcessingQuantity).toBe(15);
    expect(inputValue('#remaining')).toBe('31');

    currentlyProcessingInput.value = '112';
    currentlyProcessingInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(inputValue('#remaining')).toBe('-66');
    expect((fixture.nativeElement.querySelector('.save-button') as HTMLButtonElement).disabled).toBeTrue();

    fixture.componentInstance.newArrivalQuantity = 66;
    currentlyProcessingInput.value = '0';
    currentlyProcessingInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(inputValue('#remaining')).toBe('0');
    expect((fixture.nativeElement.querySelector('.save-button') as HTMLButtonElement).disabled).toBeFalse();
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
    const activeInventoryRequest = httpTestingController.expectOne((request) =>
      request.method === 'POST' &&
      request.url === 'http://localhost:5296/api/InventoryMaster/inventory-list' &&
      request.body.productCode === 'FDA-100' &&
      request.body.currentState === 'active'
    );
    const pastInventoryRequest = httpTestingController.expectOne((request) =>
      request.method === 'POST' &&
      request.url === 'http://localhost:5296/api/InventoryMaster/inventory-list' &&
      request.body.productCode === 'FDA-100' &&
      request.body.currentState === 'past'
    );
    activeOrdersRequest.flush({
      items: [{ productCode: 'FDA-100', productQty: 112, status: 'Delivered', statusCode: 4, inventoryRef: 81326 }],
      totalCount: 1
    });
    activeInventoryRequest.flush([]);
    pastInventoryRequest.flush([]);

    fixture.componentInstance.mrp = 250;
    fixture.componentInstance.batchNumber = 'BATCH-001';
    fixture.componentInstance.currentlyProcessingQuantity = 15;
    fixture.componentInstance.addInventory();

    const request = httpTestingController.expectOne(
      (httpRequest) => httpRequest.method === 'POST' &&
        httpRequest.url === 'http://localhost:5296/api/InventoryMaster'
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

  function createCurrentInventoryRecord(
    productCode: string,
    inventoryRef: number,
    currentStock: number
  ): CurrentInventoryRecord {
    return {
      currentStock,
      productName: 'Silk & Slope Gold',
      productWeight: 50,
      productCode,
      batchNumber: 'BATCH-001',
      mrp: 399,
      addedOn: '2026-12-10T11:11:57.682Z',
      modifiedOn: '2026-12-10T11:14:29.318Z',
      inventoryRef
    };
  }
});
