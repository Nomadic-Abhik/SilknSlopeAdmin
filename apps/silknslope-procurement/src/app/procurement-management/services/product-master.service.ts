import { HttpClient } from '@angular/common/http';
import { Injectable, isDevMode } from '@angular/core';
import { map, Observable } from 'rxjs';

interface ProductCodeDto {
  ProductCode?: string;
  productCode?: string;
}

function getApiBaseUrl(): string {
  switch (isDevMode()) {
    case true:
      return 'http://localhost:5220/api';
    default:
      return '/api';
  }
}

@Injectable({ providedIn: 'root' })
export class ProductMasterService {
  private readonly productCodesUrl = `${getApiBaseUrl()}/ProductMaster/procurement/products`;

  constructor(private readonly http: HttpClient) {}

  getAllProductCodesAndNames(): Observable<string[]> {
    return this.http.get<ProductCodeDto[]>(this.productCodesUrl).pipe(
      map((products) => {
        if (!Array.isArray(products)) {
          throw new Error('Product master API returned an invalid product list.');
        }

        return products.map((product, index) => {
          const productCode = product?.ProductCode ?? product?.productCode;
          if (typeof productCode !== 'string' || !productCode.trim()) {
            throw new Error(`Product master API returned an invalid product code at item ${index + 1}.`);
          }

          return productCode.trim();
        });
      })
    );
  }
}
