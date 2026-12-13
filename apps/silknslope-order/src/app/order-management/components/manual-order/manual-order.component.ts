import { Component, inject, OnInit } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  CreateOrderPayload,
  Order,
  OrderSource,
  OrderStatus,
  PaymentType,
  ProductCodeOption,
  ProductDetails
} from '../../models/order.model';
import { OrderService } from '../../services/order.service';

@Component({
  selector: 'orders-manual-order',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './manual-order.component.html',
  styleUrl: './manual-order.component.scss'
})
export class ManualOrderComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly orderService = inject(OrderService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly orderForm = this.formBuilder.nonNullable.group({
    customerName: ['', [Validators.required, Validators.maxLength(100)]],
    countryCode: ['+91', Validators.required],
    phone: ['', [Validators.required, Validators.pattern(/^[6-9]\d{4}[- ]?\d{5}$/)]],
    emailId: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    orderStatusId: ['', Validators.required],
    orderSourceId: ['', Validators.required],
    paymentTypeId: ['', Validators.required],
    shipmentId: ['', Validators.required],
    platformOrderId: ['', Validators.required],
    items: this.formBuilder.array([this.createItemForm()])
  });

  orderStatuses: OrderStatus[] = [];
  orderSources: OrderSource[] = [];
  paymentTypes: PaymentType[] = [];
  productCodes: ProductCodeOption[] = [];
  statusLoadError: string | null = null;
  sourceLoadError: string | null = null;
  paymentTypeLoadError: string | null = null;
  productCodeLoadError: string | null = null;
  productDetailsLoadError: string | null = null;
  orderLoadError: string | null = null;
  createPending = false;
  orderId: string | null = null;
  orderLoading = false;
  readonly productDetails = new Map<number, ProductDetails>();

  get items(): FormArray {
    return this.orderForm.controls.items;
  }

  get totalPrice(): number {
    const total = this.items.controls.reduce((sum, item) =>
      sum + Number(item.get('subTotal')?.value ?? 0), 0);
    return Math.round((total + Number.EPSILON) * 100) / 100;
  }

  get tax(): number {
    return Math.round((this.totalPrice * 0.05 + Number.EPSILON) * 100) / 100;
  }

  get total(): number {
    return Math.round((this.totalPrice + this.tax + Number.EPSILON) * 100) / 100;
  }

  ngOnInit(): void {
    this.orderId = this.route.snapshot.paramMap.get('orderId');
    this.loadLookups();

    if (this.orderId) {
      this.loadOrder(this.orderId);
    }
  }

  addItem(): void {
    this.items.push(this.createItemForm());
  }

  removeItem(index: number): void {
    if (this.items.length > 1) {
      this.items.removeAt(index);
      this.reindexProductDetails();
    }
  }

  selectProductCode(index: number, productCode: string): void {
    this.productDetails.delete(index);
    const item = this.items.at(index);
    item.patchValue({
      productName: '',
      productHsn: '',
      productWeight: 0,
      mrp: 0,
      sellingPrice: 0,
      subTotal: 0
    });
    this.productDetailsLoadError = null;

    if (!productCode) {
      return;
    }

    this.orderService.getProductByCode(productCode).subscribe({
      next: (details) => {
        if (this.items.at(index).get('productCode')?.value !== productCode) {
          return;
        }

        this.productDetails.set(index, details);
        item.patchValue({
          productName: details.name,
          productHsn: details.productHsn,
          productWeight: details.productWeight,
          mrp: details.price,
          sellingPrice: details.price,
          subTotal: details.price
        });
        this.updateSubTotal(item);
      },
      error: (error: unknown) => {
        console.error(`Unable to load product details for "${productCode}".`, error);
        this.productDetailsLoadError = 'Unable to load the selected product details.';
      }
    });
  }

  saveOrder(): void {
    if (this.createPending) {
      return;
    }

    if (this.orderForm.invalid) {
      this.orderForm.markAllAsTouched();
      return;
    }

    const value = this.orderForm.getRawValue();
    const payload: CreateOrderPayload = {
      customerName: value.customerName.trim(),
      phone: `${value.countryCode} ${value.phone.trim()}`,
      emailId: value.emailId.trim(),
      orderStatusId: value.orderStatusId,
      orderSourceId: value.orderSourceId,
      paymentTypeId: value.paymentTypeId,
      shipmentId: value.shipmentId.trim(),
      platformOrderId: value.platformOrderId.trim(),
      totalPrice: this.totalPrice,
      tax: this.tax,
      total: this.total,
      items: value.items.map((item) => ({
        productCode: item.productCode,
        productName: item.productName,
        productHsn: item.productHsn,
        productWeight: Number(item.productWeight),
        mrp: Number(item.mrp),
        quantity: Number(item.quantity),
        discountPercent: Number(item.discountPercent),
        sellingPrice: Number(item.sellingPrice),
        subTotal: Number(item.subTotal)
      }))
    };

    this.createPending = true;
    const request = this.orderId
      ? this.orderService.updateOrder(this.orderId, payload)
      : this.orderService.createOrder(payload);

    request.subscribe({
      next: () => {
        this.createPending = false;
        void this.router.navigate(['/orders']);
      },
      error: (error: unknown) => {
        console.error(`Unable to ${this.orderId ? 'update' : 'create'} manual order.`, error);
        this.createPending = false;
        this.orderLoadError = `Unable to ${this.orderId ? 'update' : 'create'} the manual order. Please try again.`;
      }
    });
  }

  cancel(): void {
    void this.router.navigate(['/orders']);
  }

  private createItemForm() {
    const itemForm = this.formBuilder.nonNullable.group({
      productCode: ['', Validators.required],
      productName: ['', Validators.required],
      productHsn: ['', Validators.required],
      productWeight: [0, [Validators.required, Validators.min(1)]],
      mrp: [0, [Validators.required, Validators.min(0)]],
      quantity: [1, [Validators.required, Validators.min(1)]],
      discountPercent: [0, [Validators.required, Validators.min(0), Validators.max(100)]],
      sellingPrice: [0, [Validators.required, Validators.min(0)]],
      subTotal: [0, [Validators.required, Validators.min(0)]]
    });

    itemForm.controls.quantity.valueChanges.subscribe(() => this.updateSubTotal(itemForm));
    itemForm.controls.discountPercent.valueChanges.subscribe(() => this.updateSubTotal(itemForm));
    itemForm.controls.sellingPrice.valueChanges.subscribe(() => this.updateSubTotal(itemForm));
    return itemForm;
  }

  private updateSubTotal(itemForm: AbstractControl): void {
    const quantity = Number(itemForm.get('quantity')?.value);
    const discountPercent = Number(itemForm.get('discountPercent')?.value);
    const sellingPrice = Number(itemForm.get('sellingPrice')?.value);
    const discountMultiplier = Math.max(0, 1 - discountPercent / 100);
    const subTotal = Math.round((quantity * sellingPrice * discountMultiplier + Number.EPSILON) * 100) / 100;
    itemForm.get('subTotal')?.setValue(subTotal);
  }

  private loadLookups(): void {
    this.orderService.getOrderOptions().subscribe({
      next: (options) => {
        this.orderStatuses = options.orderStatuses;
        this.orderSources = options.orderSources;
        this.paymentTypes = options.paymentTypes;
        this.productCodes = options.productCodes;
        this.statusLoadError = null;
        this.sourceLoadError = null;
        this.paymentTypeLoadError = null;
        this.productCodeLoadError = null;
      },
      error: (error: unknown) => {
        console.error('Unable to load order options.', error);
        this.statusLoadError = 'Unable to load order statuses.';
        this.sourceLoadError = 'Unable to load order sources.';
        this.paymentTypeLoadError = 'Unable to load payment types.';
        this.productCodeLoadError = 'Unable to load product codes.';
      }
    });
  }

  private loadOrder(orderId: string): void {
    this.orderLoading = true;
    this.orderLoadError = null;
    this.orderService.getOrderById(orderId).subscribe({
      next: (order) => {
        this.patchOrder(order);
        this.orderLoading = false;
      },
      error: (error: unknown) => {
        console.error(`Unable to load order "${orderId}".`, error);
        this.orderLoadError = 'Unable to load this order.';
        this.orderLoading = false;
      }
    });
  }

  private patchOrder(order: Order): void {
    const phoneMatch = order.phone.match(/^\+91[- ]?([6-9]\d{4}[- ]?\d{5})$/);
    this.orderForm.patchValue({
      customerName: order.customerName,
      countryCode: '+91',
      phone: phoneMatch?.[1] ?? order.phone,
      emailId: order.emailId,
      orderStatusId: order.orderStatusId,
      orderSourceId: order.orderSourceId,
      paymentTypeId: order.paymentTypeId,
      shipmentId: order.shipmentId,
      platformOrderId: order.platformOrderId
    });

    this.items.clear();
    order.items.forEach((item, index) => {
      this.items.push(this.createItemForm());
      this.items.at(index).patchValue(item);
      this.productDetails.set(index, {
        code: item.productCode,
        name: item.productName,
        productHsn: item.productHsn,
        productWeight: item.productWeight,
        price: item.mrp
      });
    });
    if (this.items.length === 0) {
      this.items.push(this.createItemForm());
    }
  }

  private reindexProductDetails(): void {
    const details = [...this.productDetails.entries()]
      .sort(([first], [second]) => first - second)
      .map(([, value]) => value);
    this.productDetails.clear();
    details.forEach((value, index) => this.productDetails.set(index, value));
  }
}
