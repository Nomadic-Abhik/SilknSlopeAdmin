export interface ProductMasterItem {
  code: string;
  name: string;
  categoryCode: string;
  categoryName: string;
  processCode: string;
  processName: string;
  productHsn: string;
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

export interface PurchaseOrderDetails {
  supplier: string;
  process: string;
  productCode: string;
  productName: string;
  productHsn: string;
  productCategory: string;
  productWeight: number;
  quantity: number;
  batchNumber: string;
  batchEntryDate: string;
  status: string;
  price: number;
  deliveryMiscCharge: number;
  totalTax: number;
  miscCharge: number;
  totalProcurementCost: number;
}

export interface PurchaseOrder {
  orderNumber: string;
  supplier: PurchaseOrderDetails['supplier'];
  process: PurchaseOrderDetails['process'];
  productCode: PurchaseOrderDetails['productCode'];
  productName: PurchaseOrderDetails['productName'];
  productHsn: PurchaseOrderDetails['productHsn'];
  productCategory: PurchaseOrderDetails['productCategory'];
  productWeight: PurchaseOrderDetails['productWeight'];
  quantity: PurchaseOrderDetails['quantity'];
  batchNumber: PurchaseOrderDetails['batchNumber'];
  batchEntryDate: PurchaseOrderDetails['batchEntryDate'];
  status: PurchaseOrderDetails['status'];
  price: PurchaseOrderDetails['price'];
  deliveryMiscCharge: PurchaseOrderDetails['deliveryMiscCharge'];
  totalTax: PurchaseOrderDetails['totalTax'];
  miscCharge: PurchaseOrderDetails['miscCharge'];
  totalProcurementCost: PurchaseOrderDetails['totalProcurementCost'];
  createdAt: string;
}
