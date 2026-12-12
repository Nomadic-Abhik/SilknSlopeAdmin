import { isDevMode } from '@angular/core';

export function getProcurementApiBaseUrl(): string {
  return isDevMode()
    ? 'http://localhost:5007/api'
    : 'https://silknslopeprocurement-dafeg0ctbsbzenct.indiasouthcentral-01.azurewebsites.net/api';
}
export function getInventoryApiBaseUrl(): string {
  return isDevMode()
    ? 'http://localhost:5296/api'
    : 'https://silknslopeinventory-fbb8ekg3arhwatfh.indiasouthcentral-01.azurewebsites.net/api';
}

export function getSkuManagementApiUrl(): string {
  return isDevMode()
    ? 'http://localhost:5220/api/SkuManagement'
    : 'https://silknslopeinventory-fbb8ekg3arhwatfh.indiasouthcentral-01.azurewebsites.net/api/SkuManagement';
}
