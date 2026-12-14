import { isDevMode } from '@angular/core';

export function getOrderApiBaseUrl(): string {
  return isDevMode() ? 'http://localhost:5146/api'
                     : 'https://silknslopeorder-cshnd3azhra9g2cy.indiasouthcentral-01.azurewebsites.net/api';
}

export function getProductApiBaseUrl(): string {
  return isDevMode()
    ? 'http://localhost:5007/api'
    : 'https://silknslopeprocurement-dafeg0ctbsbzenct.indiasouthcentral-01.azurewebsites.net/api';
}
