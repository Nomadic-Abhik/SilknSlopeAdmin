import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { OrderManagementComponent } from './order-management.component';
import { OrderService } from './services/order.service';

describe('OrderManagementComponent', () => {
  let component: OrderManagementComponent;
  let fixture: ComponentFixture<OrderManagementComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrderManagementComponent],
      providers: [
        provideRouter([]),
        {
          provide: OrderService,
          useValue: {
            getOrders: () => of({
              orders: [{
                orderId: 'order-1',
                platformOrderId: 'platform-1',
                customerName: 'Northstar Retail',
                phone: '+91 9999999999',
                emailId: 'orders@northstar.test',
                orderStatusId: 'status-1',
                orderStatusName: 'Pending',
                orderSourceId: 'source-1',
                orderSourceName: 'Phone',
                paymentTypeId: 'payment-1',
                paymentTypeName: 'Card',
                shipmentId: 'SHIP-001',
                items: [
                  {
                    productCode: 'FDA-100',
                    productName: 'Classic linen shirt',
                    productHsn: '620520',
                    productWeight: 250,
                    quantity: 2,
                    price: 999
                  }
                ],
                createdAt: '2026-12-13T00:00:00.000Z'
              }],
              totalCount: 1
            })
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(OrderManagementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('lists orders and links them to their detail route', () => {
    expect(component.orders).toHaveSize(1);
    expect(fixture.nativeElement.textContent).toContain('Northstar Retail');
    expect(fixture.nativeElement.querySelector('a[href="/manual-order/order-1"]')).toBeTruthy();
  });
});
