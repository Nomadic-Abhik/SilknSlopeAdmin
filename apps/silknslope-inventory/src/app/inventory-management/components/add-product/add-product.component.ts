import { Component, OnInit } from '@angular/core';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';

import { ProductMasterItem } from '../../inventory.models';
import { ActiveProcurementOrderService } from '../../services/active-procurement-order.service';
import { ProductMasterService } from '../../services/product-master.service';

type ApiResult<T> =
  | { status: 'success'; value: T }
  | { status: 'error'; error: unknown };

function captureApiResult<T>(request: Observable<T>): Observable<ApiResult<T>> {
  return request.pipe(
    map((value): ApiResult<T> => ({ status: 'success', value })),
    catchError((error: unknown) => of<ApiResult<T>>({ status: 'error', error }))
  );
}

@Component({
  selector: 'app-add-product',
  templateUrl: './add-product.component.html',
  styleUrls: ['./add-product.component.scss'],
  standalone: false
})
export class AddProductComponent implements OnInit {
  productCodes: string[] = [];
  selectedProductCode = '';
  selectedProduct: ProductMasterItem | null = null;
  isLoadingProductCodes = true;
  isLoadingProductDetails = false;
  productCodeLoadError: string | null = null;
  productDetailsLoadError: string | null = null;
  newArrivalQuantity: number | null = null;
  isLoadingNewArrival = false;
  newArrivalLoadError: string | null = null;
  private productDetailsRequestId = 0;

  constructor(
    private readonly productMasterService: ProductMasterService,
    private readonly activeProcurementOrderService: ActiveProcurementOrderService
  ) {}

  ngOnInit(): void {
    this.productMasterService.getProductCodes().subscribe({
      next: (productCodes) => {
        this.productCodes = productCodes;
        this.isLoadingProductCodes = false;
      },
      error: (error: unknown) => {
        console.error('Unable to load inventory product codes.', error);
        this.productCodeLoadError = 'Unable to load product codes. Refresh the page to try again.';
        this.isLoadingProductCodes = false;
      }
    });
  }

  selectProductCode(productCode: string): void {
    this.selectedProductCode = productCode;
    this.selectedProduct = null;
    this.productDetailsLoadError = null;
    this.newArrivalQuantity = null;
    this.newArrivalLoadError = null;
    const requestId = ++this.productDetailsRequestId;

    if (!productCode) {
      this.isLoadingProductDetails = false;
      this.isLoadingNewArrival = false;
      return;
    }

    this.isLoadingProductDetails = true;
    this.isLoadingNewArrival = true;
    forkJoin({
      product: captureApiResult(this.productMasterService.getProductByCode(productCode)),
      orders: captureApiResult(this.activeProcurementOrderService.getActiveProcurementOrders())
    }).subscribe(({ product, orders }) => {
      if (requestId !== this.productDetailsRequestId) {
        return;
      }

      if (product.status === 'success') {
        this.selectedProduct = product.value;
      } else {
        console.error(`Unable to load inventory product details for "${productCode}".`, product.error);
        this.productDetailsLoadError = 'Unable to load the selected product details.';
      }
      this.isLoadingProductDetails = false;

      if (orders.status === 'success') {
        this.newArrivalQuantity = orders.value
          .filter((order) =>
            order.productCode === productCode &&
            order.status.toLowerCase() === 'delivered' &&
            order.statusCode === 4
          )
          .reduce((total, order) => total + order.productQty, 0);
      } else {
        console.error(`Unable to load delivered procurement quantities for "${productCode}".`, orders.error);
        this.newArrivalLoadError = 'Unable to load the delivered order quantity.';
      }
      this.isLoadingNewArrival = false;
    });
  }

  updateNewArrivalQuantity(event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    this.newArrivalQuantity = input.value === '' ? null : Number(input.value);
  }
}
