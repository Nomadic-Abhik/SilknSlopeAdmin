import { isDevMode } from '@angular/core';

export function getProcurementApiBaseUrl(): string {
  return isDevMode() ? 'http://localhost:5007/api' : '/api';
}
export function getInventoryApiBaseUrl(): string {
  return isDevMode() ? 'http://localhost:5296/api' : '/api';
}
