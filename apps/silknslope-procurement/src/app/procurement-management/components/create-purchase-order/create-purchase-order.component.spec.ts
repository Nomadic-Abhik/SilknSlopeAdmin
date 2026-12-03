import { of } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import { ProductMasterService } from '../../services/product-master.service';
import { CreatePurchaseOrderComponent } from './create-purchase-order.component';

describe('CreatePurchaseOrderComponent', () => {
  it('calculates total procurement cost from unit price, quantity, and charges', async () => {
    await TestBed.configureTestingModule({
      imports: [CreatePurchaseOrderComponent],
      providers: [{
        provide: ProductMasterService,
        useValue: { getProductByCode: () => of(null) }
      }]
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

  it('emits the selected procurement status and resets the status field', async () => {
    await TestBed.configureTestingModule({
      imports: [CreatePurchaseOrderComponent],
      providers: [{
        provide: ProductMasterService,
        useValue: { getProductByCode: () => of(null) }
      }]
    }).compileComponents();

    const fixture = TestBed.createComponent(CreatePurchaseOrderComponent);
    const component = fixture.componentInstance;
    const emitted = jasmine.createSpy('purchaseOrderCreated');
    component.purchaseOrderCreated.subscribe(emitted);
    component.purchaseOrderForm.patchValue({
      supplier: 'SunBlessed',
      productCode: 'FDA-100',
      productHsn: 'HSN-100',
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
    expect(component.purchaseOrderForm.controls.status.value).toBe('');
  });

  it('loads process, category, product name, and weight when a product code is selected', async () => {
    const product = {
      code: 'FDA-100',
      name: 'Silk & Slope Gold',
      productHsn: 'HSN-100',
      productWeight: 25,
      processCode: 'PROC-001',
      processName: 'Fridge Dried',
      categoryCode: 'CAT-001',
      categoryName: 'Instant Coffee'
    };
    const productMasterService = jasmine.createSpyObj<ProductMasterService>(
      'ProductMasterService',
      ['getProductByCode']
    );
    productMasterService.getProductByCode.and.returnValue(of(product));

    await TestBed.configureTestingModule({
      imports: [CreatePurchaseOrderComponent],
      providers: [{ provide: ProductMasterService, useValue: productMasterService }]
    }).compileComponents();

    const fixture = TestBed.createComponent(CreatePurchaseOrderComponent);
    const component = fixture.componentInstance;
    component.purchaseOrderForm.controls.productCode.setValue('FDA-100');

    component.selectProductCode('FDA-100');

    expect(productMasterService.getProductByCode).toHaveBeenCalledWith('FDA-100');
    expect(component.purchaseOrderForm.getRawValue()).toEqual(jasmine.objectContaining({
      process: 'PROC-001',
      productCategory: 'CAT-001',
      productName: 'Silk & Slope Gold',
      productHsn: 'HSN-100',
      productWeight: 25
    }));
    expect(component.processOptions).toEqual([{ code: 'PROC-001', name: 'Fridge Dried' }]);
    expect(component.categoryOptions).toEqual([{ code: 'CAT-001', name: 'Instant Coffee' }]);
  });
});
