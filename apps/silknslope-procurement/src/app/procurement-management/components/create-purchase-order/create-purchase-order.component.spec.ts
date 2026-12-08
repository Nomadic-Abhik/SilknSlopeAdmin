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

    component.purchaseOrderForm.patchValue({
      price: 10.105,
      quantity: 3,
      deliveryMiscCharge: 0.01,
      totalTax: 0.01,
      miscCharge: 0.01
    });

    expect(component.totalProcurementCost).toBe(30.35);
  });

  it('keeps entered data until the create request succeeds', async () => {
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
    component.processOptions = [{ code: 'PROC-001', name: 'Fridge Dried' }];
    component.categoryOptions = [{ code: 'CAT-001', name: 'Instant Coffee' }];
    component.purchaseOrderForm.patchValue({
      supplier: 'SunBlessed',
      process: 'PROC-001',
      productCode: 'FDA-100',
      productHsn: 'HSN-100',
      productCategory: 'CAT-001',
      productWeight: 10,
      quantity: 1,
      status: 'In-Transit',
      deliveryDate: '2026-12-10',
      price: 10,
      deliveryMiscCharge: 0,
      totalTax: 0,
      miscCharge: 0
    });

    component.createPurchaseOrder();

    expect(emitted).toHaveBeenCalledWith(jasmine.objectContaining({ status: 'In-Transit' }));
    expect(component.purchaseOrderForm.controls.status.value).toBe('In-Transit');

    fixture.componentRef.setInput('createSuccessVersion', 1);
    fixture.detectChanges();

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

  it('loads an active request for update and emits only the editable fields', async () => {
    const productMasterService = jasmine.createSpyObj<ProductMasterService>(
      'ProductMasterService',
      ['getProductByCode']
    );
    productMasterService.getProductByCode.and.returnValue(of({
      code: 'S&S-50FDA-100',
      name: 'High & Crest',
      productHsn: 'HSN-100',
      productWeight: 50,
      processCode: 'S&SP-001',
      processName: 'Fridge Dried',
      categoryCode: 'SLP-001',
      categoryName: 'Instant Coffee'
    }));

    await TestBed.configureTestingModule({
      imports: [CreatePurchaseOrderComponent],
      providers: [{ provide: ProductMasterService, useValue: productMasterService }]
    }).compileComponents();

    const fixture = TestBed.createComponent(CreatePurchaseOrderComponent);
    const component = fixture.componentInstance;
    const emitted = jasmine.createSpy('purchaseOrderUpdated');
    component.purchaseOrderUpdated.subscribe(emitted);
    fixture.componentRef.setInput('requestToEdit', {
      orderId: '6b0e70db6284cc4e7cb55dc3',
      persisted: true,
      supplierName: 'Millatte',
      productCode: 'S&S-50FDA-100',
      categoryCode: 'SLP-001',
      categoryName: 'Instant Coffee',
      processCode: 'S&SP-001',
      processName: 'Fridge Dried',
      productWeight: 50,
      productQty: 10,
      invoiceNo: '',
      status: 'Accounted & Closed',
      orderDate: '2026-12-03',
      deliveryDate: '2026-12-10',
      price: 342,
      delivery: 100,
      tax: 17,
      misc: 5,
      totalProcurementCost: 3542
    });
    fixture.detectChanges();

    expect(component.purchaseOrderForm.controls.supplier.disabled).toBeTrue();
    expect(component.purchaseOrderForm.controls.productCode.disabled).toBeTrue();
    expect(component.purchaseOrderForm.controls.productWeight.disabled).toBeTrue();
    expect(component.purchaseOrderForm.controls.quantity.enabled).toBeTrue();
    expect(component.purchaseOrderForm.controls.status.enabled).toBeTrue();
    expect(component.purchaseOrderForm.controls.orderDate.disabled).toBeTrue();
    expect(component.purchaseOrderForm.controls.deliveryDate.disabled).toBeTrue();

    component.purchaseOrderForm.controls.status.setValue('Invoiced');
    component.purchaseOrderForm.controls.price.setValue(350);
    component.createPurchaseOrder();

    expect(emitted).toHaveBeenCalledWith({
      orderId: '6b0e70db6284cc4e7cb55dc3',
      payload: {
        invoiceNo: '',
        status: 'Invoiced',
        Price: 350,
        Delivery: 100,
        Tax: 17,
        Misc: 5,
        orderDate: '2026-12-03',
        deliveryDate: '',
        productQty: 10
      }
    });
  });
});
