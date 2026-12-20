import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of } from 'rxjs';
import { ManualOrderComponent } from './manual-order.component';
import { OrderService } from '../../services/order.service';

describe('ManualOrderComponent', () => {
  let component: ManualOrderComponent;
  let fixture: ComponentFixture<ManualOrderComponent>;
  let orderService: jasmine.SpyObj<OrderService>;

  beforeEach(async () => {
    orderService = jasmine.createSpyObj<OrderService>('OrderService', [
      'getOrderOptions',
      'getCurrentDiscount',
      'getInventoryOptions',
      'getProductByCode'
    ]);
    orderService.getOrderOptions.and.returnValue(of({
      orderStatuses: [],
      orderSources: [],
      paymentTypes: [],
      productCodes: []
    }));
    orderService.getCurrentDiscount.and.returnValue(of(12));
    orderService.getInventoryOptions.and.returnValue(of([]));
    orderService.getProductByCode.and.returnValue(of({
      code: 'FDA-100',
      name: 'Test product',
      productHsn: '1234',
      productWeight: 50,
      price: 0
    }));

    await TestBed.configureTestingModule({
      imports: [ManualOrderComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({}) } }
        },
        { provide: Router, useValue: { navigate: jasmine.createSpy('navigate') } },
        { provide: OrderService, useValue: orderService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ManualOrderComponent);
    component = fixture.componentInstance;
    component.items.at(0).patchValue({ subTotal: 100 });
    fixture.detectChanges();
  });

  it('shows the requested price fields in order and calculates base price, tax, and total', () => {
    const labels = Array.from(
      fixture.nativeElement.querySelectorAll('.totals-grid label'),
      (label: HTMLLabelElement) => label.textContent?.trim()
    );

    expect(labels).toEqual([
      'Subtotal (INR)',
      'Coupon Code',
      'Discounted Price (INR)',
      'Base Price before Tax (INR)',
      'Tax (5%) (INR)',
      'Total (INR)'
    ]);
    expect(component.discountedPrice).toBe(100);
    expect(component.basePrice).toBe(95);
    expect(component.tax).toBe(5);
    expect(component.total).toBe(100);
  });

  it('uses the coupon-adjusted price for the base price and tax', () => {
    component.couponDiscountPercent = 10;

    expect(component.discountedPrice).toBe(90);
    expect(component.basePrice).toBe(85.5);
    expect(component.tax).toBe(4.5);
    expect(component.total).toBe(90);
  });

  it('fetches and binds the discount when source 2 is selected after a product', () => {
    component.items.at(0).get('productCode')?.setValue('FDA-100');
    component.selectProductCode(0, 'FDA-100');
    expect(orderService.getCurrentDiscount).not.toHaveBeenCalled();

    component.orderForm.controls.orderSourceId.setValue('2');
    fixture.detectChanges();

    expect(orderService.getCurrentDiscount).toHaveBeenCalledWith('FDA-100');
    expect(component.items.at(0).get('discountPercent')?.value).toBe(12);
    expect((fixture.nativeElement.querySelector('#discount-0') as HTMLInputElement).value).toBe('12');
  });

  it('fetches the discount when a product is selected with source 2 active', () => {
    component.orderForm.controls.orderSourceId.setValue('2');
    component.items.at(0).get('productCode')?.setValue('FDA-100');

    component.selectProductCode(0, 'FDA-100');

    expect(orderService.getCurrentDiscount).toHaveBeenCalledWith('FDA-100');
    expect(component.items.at(0).get('discountPercent')?.value).toBe(12);
  });

  it('rounds the total up to the next whole amount', () => {
    component.items.at(0).patchValue({ subTotal: 339.16 });
    fixture.detectChanges();

    expect(component.basePrice + component.tax).toBeCloseTo(339.16, 2);
    expect(component.total).toBe(340);
    expect(fixture.nativeElement.querySelector('#total').value).toBe('340');
  });
});
