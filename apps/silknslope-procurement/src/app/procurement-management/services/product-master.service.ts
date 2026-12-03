import { HttpClient } from '@angular/common/http';
import { Injectable, isDevMode } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ProductMasterItem } from '../models/purchase-order.model';

interface ProductCodeDto {
  productCode: string;
}

interface ProductByCodeDto extends ProductCodeDto {
  productName: string;
  HSNCode: string;
  productWeight: number | string;
  processCode: string;
  ProcessName: string;
  categoryCode: string;
  CategoryName: string;
}

interface ProcurementStatusDto {
  status: string;
}

function getApiBaseUrl(): string {
  switch (isDevMode()) {
    case true:
      return 'http://localhost:5007/api';
    default:
      return '/api';
  }
}

@Injectable({ providedIn: 'root' })
export class ProductMasterService {
  private readonly productMasterUrl = `${getApiBaseUrl()}/ProductMaster`;

  constructor(private readonly http: HttpClient) {}

  getAllProductCodesAndNames(): Observable<string[]> {
    return this.http.get<ProductCodeDto[] | ProductCodeDto>(
      `${this.productMasterUrl}/procurement/products`
    ).pipe(
      map((products) => {
        if (!products || typeof products !== 'object') {
          throw new Error('Product master API returned an invalid product list.');
        }

        const productList = Array.isArray(products) ? products : [products];
        return productList.map((product, index) => {
          const productCode = product?.productCode;
          if (typeof productCode !== 'string' || !productCode.trim()) {
            throw new Error(`Product master API returned an invalid product code at item ${index + 1}.`);
          }

          return productCode.trim();
        });
      })
    );
  }

  getProcurementStatuses(): Observable<string[]> {
    return this.http.get<ProcurementStatusDto[] | ProcurementStatusDto>(
      `${this.productMasterUrl}/procurement-status`
    ).pipe(
      map((statuses) => {
        if (!statuses || typeof statuses !== 'object') {
          throw new Error('Product master API returned an invalid procurement status list.');
        }

        const statusList = Array.isArray(statuses) ? statuses : [statuses];
        return statusList.map((item, index) => {
          if (typeof item?.status !== 'string' || !item.status.trim()) {
            throw new Error(`Product master API returned an invalid procurement status at item ${index + 1}.`);
          }

          return item.status.trim();
        });
      })
    );
  }

  getProductByCode(productCode: string): Observable<ProductMasterItem> {
    return this.http.get<ProductByCodeDto[]>(
      `${this.productMasterUrl}/${encodeURIComponent(productCode)}`
    ).pipe(
      map((products) => {
        if (!Array.isArray(products) || products.length === 0) {
          throw new Error(`Product master API returned no product for code "${productCode}".`);
        }

        return this.fromProductDto(products[0]);
      })
    );
  }

  private fromProductDto(dto: ProductByCodeDto): ProductMasterItem {
    const code = this.getRequiredText('product code', dto.productCode);
    const productWeight = Number(dto.productWeight);

    if (!Number.isFinite(productWeight) || productWeight <= 0) {
      throw new Error(`Product "${code}" has an invalid or missing weight.`);
    }

    return {
      code,
      name: this.getRequiredText('product name', dto.productName),
      productHsn: this.getRequiredText('product HSN', dto.HSNCode),
      productWeight,
      processCode: this.getRequiredText('process code', dto.processCode),
      processName: this.getRequiredText('process name', dto.ProcessName),
      categoryCode: this.getRequiredText('category code', dto.categoryCode),
      categoryName: this.getRequiredText('category name', dto.CategoryName)
    };
  }

  private getRequiredText(field: string, ...values: Array<string | undefined>): string {
    const value = values.find((candidate) => typeof candidate === 'string' && candidate.trim());
    if (!value) {
      throw new Error(`Product master API returned a product with a missing ${field}.`);
    }

    return value.trim();
  }
}
