import { TestBed } from '@angular/core/testing';
import { CreatePurchaseOrderComponent } from './create-purchase-order.component';

describe('CreatePurchaseOrderComponent', () => {
  it('calculates total procurement cost from unit price, quantity, and charges', async () => {
    await TestBed.configureTestingModule({
      imports: [CreatePurchaseOrderComponent]
    }).compileComponents();

    const fixture = TestBed.createComponent(CreatePurchaseOrderComponent);
    const component = fixture.componentInstance;
    component.purchaseOrderForm.patchValue({
      price: 10.5,
      quantity: 3,
      deliveryMiscCharge: 2,
      totalTax: 1.5,
      miscCharge: 3
    });

    expect(component.totalProcurementCost).toBe(38);
  });

  it('emits the selected procurement status and resets to Pre-Order', async () => {
    await TestBed.configureTestingModule({
      imports: [CreatePurchaseOrderComponent]
    }).compileComponents();

    const fixture = TestBed.createComponent(CreatePurchaseOrderComponent);
    const component = fixture.componentInstance;
    const emitted = jasmine.createSpy('purchaseOrderCreated');
    component.purchaseOrderCreated.subscribe(emitted);
    component.purchaseOrderForm.patchValue({
      supplier: 'SunBlessed',
      productCode: 'FDA-100',
      productWeight: 10,
      quantity: 1,
      batchNumber: 'B24A001',
      status: 'In-Transit',
      price: 10,
      deliveryMiscCharge: 0,
      totalTax: 0,
      miscCharge: 0
    });

    component.createPurchaseOrder();

    expect(emitted).toHaveBeenCalledWith(jasmine.objectContaining({ status: 'In-Transit' }));
    expect(component.purchaseOrderForm.controls.status.value).toBe('Pre-Order');
  });
});
