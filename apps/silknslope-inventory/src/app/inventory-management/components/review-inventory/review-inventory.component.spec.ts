import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CurrentInventoryRecord, InventoryListFilter } from '../../inventory.models';
import { ReviewInventoryComponent } from './review-inventory.component';

describe('ReviewInventoryComponent', () => {
  const inventoryUrl = 'http://localhost:5296/api/InventoryMaster/inventory-list';
  let fixture: ComponentFixture<ReviewInventoryComponent>;
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ReviewInventoryComponent],
      imports: [CommonModule],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(ReviewInventoryComponent);
    httpTestingController = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('prompts for a product before loading inventory', () => {
    httpTestingController.expectNone(inventoryUrl);
    fixture.detectChanges();

    const sections = fixture.nativeElement.querySelectorAll('.stock-panel') as NodeListOf<HTMLElement>;
    expect(sections[0].textContent).toContain('Please select ProductCode.');
    expect(sections[1].textContent).toContain('Please select ProductCode.');
  });

  it('loads active and past records for the selected product', () => {
    fixture.componentInstance.selectProductCode('STOCK-1');

    expectInventoryRequest('STOCK-1', 'active').flush([createInventoryRecord('STOCK-1', 4)]);
    expectInventoryRequest('STOCK-1', 'past').flush([createInventoryRecord('PAST-1', 0)]);
    fixture.detectChanges();

    const sections = fixture.nativeElement.querySelectorAll('.stock-panel') as NodeListOf<HTMLElement>;
    expect(sections[0].textContent).toContain('STOCK-1');
    expect(sections[0].textContent).not.toContain('PAST-1');
    expect(sections[1].textContent).toContain('PAST-1');
    expect(sections[1].textContent).not.toContain('STOCK-1');
    expect(sections[0].textContent).toContain('Page 1 of 1');
    expect(sections[0].textContent).toContain('Current stock');
    expect(sections[0].textContent).toContain('Dec 9, 2026');
    expect(sections[0].textContent).not.toContain('Inventory ref');
    expect(sections[0].textContent).not.toContain('81326');
  });

  it('paginates selected product records locally', () => {
    fixture.componentInstance.selectProductCode('STOCK');
    expectInventoryRequest('STOCK', 'active').flush(
      Array.from({ length: 11 }, (_, index) => createInventoryRecord(`STOCK-${index + 1}`, 4))
    );
    expectInventoryRequest('STOCK', 'past').flush([]);
    fixture.detectChanges();

    fixture.componentInstance.goToStockRegisteredPage(2);
    fixture.detectChanges();

    const stockRegisteredSection = fixture.nativeElement.querySelector('.stock-panel') as HTMLElement;
    expect(stockRegisteredSection.textContent).toContain('STOCK-11');
    expect(stockRegisteredSection.textContent).not.toContain('STOCK-1 Product');
    expect(stockRegisteredSection.textContent).toContain('Page 2 of 2');
  });

  function expectInventoryRequest(productCode: string, stockFilter: InventoryListFilter) {
    return httpTestingController.expectOne((request) =>
      request.url === inventoryUrl &&
      request.method === 'POST' &&
      request.body.productCode === productCode &&
      request.body.currentState === stockFilter
    );
  }

  function createInventoryRecord(productCode: string, currentStock: number): CurrentInventoryRecord {
    return {
      productCode,
      productName: `Product ${productCode}`,
      productWeight: 50,
      batchNumber: `B-${productCode}`,
      mrp: 100,
      addedOn: '2026-12-09T12:00:00.000Z',
      modifiedOn: '2026-12-10T11:14:29.318Z',
      inventoryRef: 81326,
      currentStock
    };
  }
});
