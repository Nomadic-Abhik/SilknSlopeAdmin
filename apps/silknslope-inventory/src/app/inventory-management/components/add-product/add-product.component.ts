import { Component, OnInit } from '@angular/core';

import { ProductMasterItem } from '../../inventory.models';
import { ProductMasterService } from '../../services/product-master.service';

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
  private productDetailsRequestId = 0;

  constructor(private readonly productMasterService: ProductMasterService) {}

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
    const requestId = ++this.productDetailsRequestId;

    if (!productCode) {
      this.isLoadingProductDetails = false;
      return;
    }

    this.isLoadingProductDetails = true;
    this.productMasterService.getProductByCode(productCode).subscribe({
      next: (product) => {
        if (requestId !== this.productDetailsRequestId) {
          return;
        }

        this.selectedProduct = product;
        this.isLoadingProductDetails = false;
      },
      error: (error: unknown) => {
        if (requestId !== this.productDetailsRequestId) {
          return;
        }

        console.error(`Unable to load inventory product details for "${productCode}".`, error);
        this.productDetailsLoadError = 'Unable to load the selected product details.';
        this.isLoadingProductDetails = false;
      }
    });
  }
}
