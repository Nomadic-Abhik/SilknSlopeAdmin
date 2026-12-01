import { HttpClient } from '@angular/common/http';
import { Injectable, isDevMode } from '@angular/core';
import { map, Observable } from 'rxjs';

interface SupplierDto {
  supplierName?: string;
}

function getSupplierMasterUrl(): string {
  switch (isDevMode()) {
    case true:
      return 'http://localhost:5007/api/SupplierMaster';
    default:
      return '/api/SupplierMaster';
  }
}

@Injectable({ providedIn: 'root' })
export class SupplierMasterService {
  constructor(private readonly http: HttpClient) {}

  getSuppliers(): Observable<string[]> {
    return this.http.get<SupplierDto[]>(getSupplierMasterUrl()).pipe(
      map((suppliers) => {
        if (!Array.isArray(suppliers)) {
          throw new Error('Supplier master API returned an invalid supplier list.');
        }

        return suppliers.map((supplier, index) => {
          const supplierName = supplier?.supplierName;
          if (typeof supplierName !== 'string' || !supplierName.trim()) {
            throw new Error(`Supplier master API returned an invalid supplier at item ${index + 1}.`);
          }

          return supplierName.trim();
        });
      })
    );
  }
}
