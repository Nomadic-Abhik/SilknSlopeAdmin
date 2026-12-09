import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InventoryRecord } from '../../inventory.models';
import { ReviewInventoryComponent } from './review-inventory.component';

describe('ReviewInventoryComponent', () => {
  const inventoryUrl = 'http://localhost:5007/api/InventoryMaster';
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

  it('loads the two stock filters with default page size 10', () => {
    const registeredRequest = expectInventoryRequest('registered', 1, 10);
    const pastRequest = expectInventoryRequest('past', 1, 10);
    registeredRequest.flush({
      items: [createInventoryRecord('STOCK-1', 4)],
      totalCount: 11
    });
    pastRequest.flush({
      items: [createInventoryRecord('PAST-1', 0)],
      totalCount: 1
    });
    fixture.detectChanges();

    const sections = fixture.nativeElement.querySelectorAll('.stock-panel') as NodeListOf<HTMLElement>;
    expect(sections[0].textContent).toContain('STOCK-1');
    expect(sections[0].textContent).not.toContain('PAST-1');
    expect(sections[1].textContent).toContain('PAST-1');
    expect(sections[1].textContent).not.toContain('STOCK-1');
    expect(sections[0].textContent).toContain('Page 1 of 2');
  });

  it('requests the next page from the server', () => {
    expectInventoryRequest('registered', 1, 10).flush({
      items: [createInventoryRecord('STOCK-1', 4)],
      totalCount: 11
    });
    expectInventoryRequest('past', 1, 10).flush({
      items: [],
      totalCount: 0
    });
    fixture.detectChanges();

    fixture.componentInstance.goToStockRegisteredPage(2);
    expectInventoryRequest('registered', 2, 10).flush({
      items: [createInventoryRecord('STOCK-2', 1)],
      totalCount: 11
    });
    fixture.detectChanges();

    const stockRegisteredSection = fixture.nativeElement.querySelector('.stock-panel') as HTMLElement;
    expect(stockRegisteredSection.textContent).toContain('STOCK-2');
  });

  function expectInventoryRequest(stockFilter: string, pageNumber: number, pageSize: number) {
    return httpTestingController.expectOne((request) =>
      request.url === inventoryUrl &&
      request.params.get('stockFilter') === stockFilter &&
      request.params.get('pageNumber') === String(pageNumber) &&
      request.params.get('pageSize') === String(pageSize)
    );
  }

  function createInventoryRecord(productCode: string, currentStock: number): InventoryRecord {
    return {
      process: 'Fridge Dried',
      productCode,
      productName: `Product ${productCode}`,
      productCategory: 'Instant Coffee',
      productWeight: 50,
      quantity: 5,
      mrp: 100,
      batchNumber: `B-${productCode}`,
      currentStock
    };
  }
});
