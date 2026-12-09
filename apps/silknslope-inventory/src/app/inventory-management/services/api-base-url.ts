import { isDevMode } from '@angular/core';

export function getApiBaseUrl(): string {
  return isDevMode() ? 'http://localhost:5007/api' : '/api';
}
