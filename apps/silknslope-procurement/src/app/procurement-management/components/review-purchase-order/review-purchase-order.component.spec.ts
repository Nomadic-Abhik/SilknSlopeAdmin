import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProcurementRequest } from '../../models/purchase-order.model';
import { ReviewPurchaseOrderComponent } from './review-purchase-order.component';

describe('ReviewPurchaseOrderComponent', () => {
  let fixture: ComponentFixture<ReviewPurchaseOrderComponent>;
  let component: ReviewPurchaseOrderComponent;

  const request: ProcurementRequest = {
    orderId: 'order-1',
    persisted: true,
    supplierName: 'Supplier',
    productCode: 'PRODUCT-1',
    categoryCode: 'CATEGORY-1',
    categoryName: 'Category',
    processCode: 'PROCESS-1',
    processName: 'Process',
    productWeight: 10,
    productQty: 1,
    invoiceNo: '',
    status: 'In-Transit',
    orderDate: '2026-12-01',
    deliveryDate: '',
    price: 10,
    deliveryCharge: 0,
    tax: 0,
    misc: 0,
    totalProcurementCost: 10
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReviewPurchaseOrderComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(ReviewPurchaseOrderComponent);
    component = fixture.componentInstance;
  });

  it('does not select a delivered order and shows the inventory message', () => {
    const requestSelected = jasmine.createSpy('requestSelected');
    component.requestSelected.subscribe(requestSelected);
    component.orders = [{ ...request, status: ' Delivered ' }];
    fixture.detectChanges();

    const row = fixture.nativeElement.querySelector('tbody tr') as HTMLTableRowElement;
    row.click();
    fixture.detectChanges();

    expect(requestSelected).not.toHaveBeenCalled();
    expect(row.classList.contains('selectable')).toBeFalse();
    expect(row.classList.contains('delivered')).toBeTrue();
    expect(component.message).toBe('Order is delivered and Please Update the Inventory before proceeding.');
    expect(fixture.nativeElement.querySelector('.delivered-toast').textContent).toContain(
      'Order is delivered and Please Update the Inventory before proceeding'
    );
  });

  it('keeps non-delivered orders selectable for editing', () => {
    const requestSelected = jasmine.createSpy('requestSelected');
    component.requestSelected.subscribe(requestSelected);
    component.orders = [request];
    fixture.detectChanges();

    const row = fixture.nativeElement.querySelector('tbody tr') as HTMLTableRowElement;
    row.click();

    expect(requestSelected).toHaveBeenCalledWith(request);
    expect(component.message).toBeNull();
  });
});
