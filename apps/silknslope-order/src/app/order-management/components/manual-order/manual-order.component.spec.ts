import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of } from 'rxjs';
import { ManualOrderComponent } from './manual-order.component';
import { OrderService } from '../../services/order.service';

describe('ManualOrderComponent', () => {
  let component: ManualOrderComponent;
  let fixture: ComponentFixture<ManualOrderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ManualOrderComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({}) } }
        },
        { provide: Router, useValue: { navigate: jasmine.createSpy('navigate') } },
        {
          provide: OrderService,
          useValue: {
            getOrderOptions: () => of({
              orderStatuses: [],
              orderSources: [],
              paymentTypes: [],
              productCodes: []
            })
          }
        }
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

  it('rounds the total up to the next whole amount', () => {
    component.items.at(0).patchValue({ subTotal: 339.16 });
    fixture.detectChanges();

    expect(component.basePrice + component.tax).toBeCloseTo(339.16, 2);
    expect(component.total).toBe(340);
    expect(fixture.nativeElement.querySelector('#total').value).toBe('340');
  });
});
