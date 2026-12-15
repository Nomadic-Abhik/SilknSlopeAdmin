export interface OrderStatus {
  id: string;
  name: string;
}

export interface OrderSource {
  id: string;
  name: string;
}

export interface PaymentType {
  id: string;
  name: string;
}

export interface ProductCodeOption {
  name: string;
  value: string;
  weight: number;
  categoryName: string;
}

export interface InventoryOption {
  batchNumber: string;
  mrp: number;
}

export interface OrderOptions {
  orderStatuses: OrderStatus[];
  orderSources: OrderSource[];
  paymentTypes: PaymentType[];
  productCodes: ProductCodeOption[];
}

export interface OrderItem {
  productCode: string;
  productName: string;
  productHsn: string;
  productWeight: number;
  batchNumber: string;
  mrp: number;
  quantity: number;
  discountPercent: number;
  sellingPrice: number;
  subTotal: number;
}

export interface Order {
  orderId: string;
  platformOrderId: string;
  customerName: string;
  phone: string;
  emailId: string;
  orderStatusId: string;
  orderStatusName: string;
  orderSourceId: string;
  orderSourceName: string;
  paymentTypeId: string;
  paymentTypeName: string;
  shipmentId: string;
  couponCode?: string;
  items: OrderItem[];
  createdAt: string;
}

export interface CreateOrderPayload {
  customerName: string;
  phone: string;
  emailId: string;
  orderStatusId: string;
  orderSourceId: string;
  paymentTypeId: string;
  shipmentId: string;
  platformOrderId: string;
  couponCode?: string;
  items: OrderItem[];
  totalPrice: number;
  tax: number;
  total: number;
}

export interface OrdersPage {
  orders: Order[];
  totalCount: number;
}

export interface ProductDetails {
  code: string;
  name: string;
  productHsn: string;
  productWeight: number;
  price: number;
}
