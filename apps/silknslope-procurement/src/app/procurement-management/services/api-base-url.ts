import { isDevMode } from '@angular/core';

export function getProcurementApiBaseUrl(): string {
  return isDevMode()
    ? 'http://localhost:5007/api'
    : 'https://silknslopeprocurement-dafeg0ctbsbzenct.indiasouthcentral-01.azurewebsites.net/api';
}
