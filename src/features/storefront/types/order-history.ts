/**
 * A customer's saved orders, as the account pages and CRM read them.
 * Money is integer minor units with `currency` (VAT included); timestamps are
 * ISO 8601 UTC. Order IDs look like `O-123456`.
 */

/** Order status as stored (`OrderStatus`), lowercase on the wire. */
export type OrderState = "placed" | "cancelled" | "completed";

/**
 * Payment of the order, from its latest `Payment`: `pending` until Accounting
 * approves it (`paid`) or rejects it (`failed`).
 */
export type OrderPaymentState = "pending" | "paid" | "failed" | "cancelled";

export interface OrderSummary {
  orderId: string;
  placedAt: string;
  status: OrderState;
  payment: OrderPaymentState;
  currency: string;
  grandTotalMinor: number;
  /** Sum of the line quantities */
  itemCount: number;
  /** Name of the first line, for the list ("Mug and 2 more") */
  firstItemName: string | null;
}

export interface OrderLineView {
  orderLineId: string;
  offerItemId: string;
  productId: string;
  /** Snapshot at purchase */
  productName: string;
  variantLabel: string;
  quantity: number;
  unitPriceMinor: number;
  totalMinor: number;
}

export interface OrderAddressView {
  recipientName: string;
  street: string;
  postalCode: string;
  city: string;
  country: string;
}

export interface OrderDetail extends OrderSummary {
  lines: OrderLineView[];
  itemsSubtotalMinor: number;
  shippingMinor: number;
  discountTotalMinor: number;
  taxTotalMinor: number;
  shippingMethod: { code: string; name: string; carrierCode: string };
  deliveryAddress: OrderAddressView | null;
  discounts: { label: string; amountMinor: number }[];
  /** Payment reference of the latest payment, e.g. `PAY-123456-ab12cd` */
  paymentReference: string | null;
}

/** Logistics shipment status (contract 1.3.0). */
export type ShipmentStatus =
  | "CREATED"
  | "LABEL_CREATED"
  | "IN_TRANSIT"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "DELIVERY_FAILED"
  | "RETURNED"
  | "CANCELLED";

export interface ShipmentView {
  shipmentId: string;
  carrierCode: string;
  trackingNumber: string;
  status: ShipmentStatus;
  updatedAt: string;
}

export interface ShipmentEventView {
  previousStatus: ShipmentStatus;
  status: ShipmentStatus;
  updatedAt: string;
}

/**
 * Delivery of one order, from Logistics:
 * - `not_requested`: the payment is not approved, so no shipment is requested yet;
 * - `preparing`: paid, Logistics has no shipment for the order yet;
 * - `shipped`: the shipment, with its history (null when only the history failed);
 * - `unavailable`: Logistics could not be asked (not configured or not reachable).
 */
export type OrderDelivery =
  | { state: "not_requested" }
  | { state: "preparing" }
  | {
      state: "shipped";
      shipment: ShipmentView;
      events: ShipmentEventView[] | null;
    }
  | { state: "unavailable" };

/** The invoice Accounting issued for the order, if any. */
export interface OrderInvoiceView {
  invoiceId: string;
  issuedAt: string;
}

/** One order as CRM's support screens read it (CRM's proposal, `api/storefront-proposal.yaml`). */
export interface CustomerOrderSummary {
  orderId: string;
  customerId: string;
  placedAt: string;
  items: {
    offerItemId: string;
    productName: string;
    variantLabel: string;
    quantity: number;
    unitPriceMinor: number;
    totalMinor: number;
  }[];
  /** Grand total in currency units with 2 decimals (CRM's proposal), e.g. 59.9 */
  total: number;
  totalMinor: number;
  currency: string;
}
