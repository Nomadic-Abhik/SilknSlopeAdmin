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

export interface ProcurementStatusMasterItem {
  code: string;
  name: string;
}

export interface PurchaseOrderDetails {
  supplier: string;
  process: string;
  processName: string;
  productCode: string;
  productName: string;
  productHsn: string;
  productCategory: string;
  categoryName: string;
  invoiceNo: string;
  productWeight: number;
  quantity: number;
  status: string;
  orderDate: string;
  deliveryDate: string;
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
  status: PurchaseOrderDetails['status'];
  orderDate: PurchaseOrderDetails['orderDate'];
  deliveryDate: PurchaseOrderDetails['deliveryDate'];
  price: PurchaseOrderDetails['price'];
  deliveryMiscCharge: PurchaseOrderDetails['deliveryMiscCharge'];
  totalTax: PurchaseOrderDetails['totalTax'];
  miscCharge: PurchaseOrderDetails['miscCharge'];
  totalProcurementCost: PurchaseOrderDetails['totalProcurementCost'];
  createdAt: string;
}

export interface ProcurementRequest {
  orderId: string;
  persisted: boolean;
  supplierName: string;
  productCode: string;
  categoryCode: string;
  categoryName: string;
  processCode: string;
  processName: string;
  productWeight: number;
  productQty: number;
  invoiceNo: string;
  status: string;
  orderDate: string;
  deliveryDate: string;
  price: number;
  delivery: number;
  tax: number;
  misc: number;
  totalProcurementCost: number;
}

export interface ProcurementOrdersPage {
  orders: ProcurementRequest[];
  totalCount: number;
}

export interface UpdateProcurementOrderPayload {
  invoiceNo: string;
  status: string;
  Price: number;
  Delivery: number;
  Tax: number;
  Misc: number;
  orderDate: string;
  deliveryDate: string;
  productQty: number;
}
