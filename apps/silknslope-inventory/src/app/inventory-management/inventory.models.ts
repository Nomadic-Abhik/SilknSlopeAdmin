export interface ProductMasterItem {
  code: string;
  name: string;
  categoryCode: string;
  categoryName: string;
  processCode: string;
  processName: string;
  productWeight: number;
}

export interface ProcessMasterItem {
  code: string;
  name: string;
}

export interface CategoryMasterItem {
  code: string;
  name: string;
}

export interface CurrentInventoryRecord {
  currentStock: number;
  productName: string;
  productWeight: number;
  productCode: string;
  batchNumber: string;
  mrp: number;
  addedOn: string;
  modifiedOn: string;
  inventoryRef: number;
}

export type InventoryListFilter = 'active' | 'past';

export interface AddInventoryPayload {
  productCode: string;
  inventoryRef: number;
  mrp: number;
  batchNumber: string;
  currentlyProcessing: number;
  remaining: number;
}

