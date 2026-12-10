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

export interface InventoryRecord {
  process: string;
  productCode: string;
  productName: string;
  productCategory: string;
  productWeight: number;
  quantity: number;
  mrp: number;
  batchNumber: string;
  currentStock: number;
}

export interface AddInventoryPayload {
  productCode: string;
  inventoryRef: number;
  mrp: number;
  batchNumber: string;
  currentlyProcessing: number;
  remaining: number;
}

export type InventoryStockFilter = 'registered' | 'past';

export interface InventoryPage {
  items: InventoryRecord[];
  totalCount: number;
}
