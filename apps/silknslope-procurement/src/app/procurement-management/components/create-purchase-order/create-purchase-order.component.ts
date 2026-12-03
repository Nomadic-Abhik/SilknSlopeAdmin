import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  CategoryMasterItem,
  ProcessMasterItem,
  ProductMasterItem,
  PurchaseOrderDetails
} from '../../models/purchase-order.model';
import { ProductMasterService } from '../../services/product-master.service';

@Component({
  selector: 'procurement-create-purchase-order',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './create-purchase-order.component.html',
  styleUrl: './create-purchase-order.component.scss'
})
export class CreatePurchaseOrderComponent {
  @Input() supplierList: string[] = [];
  @Input() supplierLoadError: string | null = null;
  @Input() productCodeMasterList: string[] = [];
  @Input() productCodeLoadError: string | null = null;
  @Input() statusList: string[] = [];
  @Input() statusLoadError: string | null = null;
  processOptions: ProcessMasterItem[] = [];
  categoryOptions: CategoryMasterItem[] = [];
  productDetailsLoadError: string | null = null;
  @Output() readonly purchaseOrderCreated = new EventEmitter<PurchaseOrderDetails>();

  readonly purchaseOrderForm = this.formBuilder.nonNullable.group({
    supplier: ['', [Validators.required, Validators.maxLength(100)]],
    process: ['', Validators.required],
    productName: ['', Validators.required],
    productHsn: ['', Validators.required],
    productCode: ['', Validators.required],
    productCategory: ['', Validators.required],
    productWeight: [0, [Validators.required, Validators.min(1)]],
    quantity: [1, [Validators.required, Validators.min(1)]],
    batchNumber: ['', [Validators.required, Validators.pattern('^[A-Za-z0-9-]+$')]],
    batchEntryDate: [this.getCurrentDateTime(), Validators.required],
    status: ['', Validators.required],
    price: [0, [Validators.required, Validators.min(0.01)]],
    deliveryMiscCharge: [0, [Validators.required, Validators.min(0)]],
    totalTax: [0, [Validators.required, Validators.min(0)]],
    miscCharge: [0, [Validators.required, Validators.min(0)]]
  });

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly productMasterService: ProductMasterService
  ) {
    this.purchaseOrderForm.controls.productName.disable();
    this.purchaseOrderForm.controls.productCategory.disable();
    this.purchaseOrderForm.controls.process.disable();
  }

  get totalProcurementCost(): number {
    const { price, quantity, deliveryMiscCharge, totalTax, miscCharge } = this.purchaseOrderForm.getRawValue();
    return Number(price) * Number(quantity) +
      Number(deliveryMiscCharge) +
      Number(totalTax) +
      Number(miscCharge);
  }

  selectProductCode(productCode: string): void {
    this.productDetailsLoadError = null;
    this.processOptions = [];
    this.categoryOptions = [];
    this.purchaseOrderForm.patchValue({
      process: '',
      productName: '',
      productHsn: '',
      productCategory: '',
      productWeight: 0
    });

    if (!productCode) {
      return;
    }

    this.productMasterService.getProductByCode(productCode).subscribe({
      next: (product) => {
        if (this.purchaseOrderForm.controls.productCode.value !== productCode) {
          return;
        }

        this.processOptions = [{ code: product.processCode, name: product.processName }];
        this.categoryOptions = [{ code: product.categoryCode, name: product.categoryName }];
        this.purchaseOrderForm.patchValue({
          process: product.processCode,
          productName: product.name,
          productHsn: product.productHsn,
          productCategory: product.categoryCode,
          productWeight: product.productWeight
        });
      },
      error: (error: unknown) => {
        if (this.purchaseOrderForm.controls.productCode.value !== productCode) {
          return;
        }

        console.error(`Unable to load product details for "${productCode}".`, error);
        this.productDetailsLoadError = 'Unable to load the selected product details.';
      }
    });
  }

  createPurchaseOrder(): void {
    if (this.purchaseOrderForm.invalid) {
      this.purchaseOrderForm.markAllAsTouched();
      return;
    }

    const value = this.purchaseOrderForm.getRawValue();
    this.purchaseOrderCreated.emit({
      ...value,
      productWeight: Number(value.productWeight),
      quantity: Number(value.quantity),
      price: Number(value.price),
      deliveryMiscCharge: Number(value.deliveryMiscCharge),
      totalTax: Number(value.totalTax),
      miscCharge: Number(value.miscCharge),
      totalProcurementCost: this.totalProcurementCost
    });
    this.purchaseOrderForm.reset({
      supplier: '',
      process: '',
      productName: '',
      productHsn: '',
      productCode: '',
      productCategory: '',
      productWeight: 0,
      quantity: 1,
      batchNumber: '',
      batchEntryDate: this.getCurrentDateTime(),
      status: '',
      price: 0,
      deliveryMiscCharge: 0,
      totalTax: 0,
      miscCharge: 0
    });
    this.processOptions = [];
    this.categoryOptions = [];
    this.productDetailsLoadError = null;
  }

  private getCurrentDateTime(): string {
    const now = new Date();
    const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    return localDate.toISOString().slice(0, 16);
  }
}
