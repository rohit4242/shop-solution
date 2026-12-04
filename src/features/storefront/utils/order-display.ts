/**
 * Wording and formatting for the customer's order pages (pure functions).
 * Status names follow the shared terms: payment (Accounting) and shipment
 * (Logistics, contract 1.3.0).
 */

import type {
  OrderDelivery,
  OrderPaymentState,
  OrderState,
  ShipmentStatus,
} from "../types/order-history";

/** Minor units → "€12.34" (EUR only for now, like the rest of the shop). */
export function formatMinor(amountMinor: number): string {
  return `€${(amountMinor / 100).toFixed(2)}`;
}

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Berlin",
});

/** ISO timestamp → "3 Dec 2026, 14:05" in the shop's time zone. */
export function formatOrderDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : DATE_FORMAT.format(date);
}

export interface StatusLabel {
  text: string;
  tone: "neutral" | "success" | "warning" | "error";
}

const PAYMENT_LABELS: Record<OrderPaymentState, StatusLabel> = {
  pending: { text: "Pending Accounting approval", tone: "warning" },
  paid: { text: "Paid", tone: "success" },
  failed: { text: "Payment rejected", tone: "error" },
  cancelled: { text: "Payment cancelled", tone: "neutral" },
};

/** The order's state as one label: a cancelled order says so; otherwise its payment. */
export function orderStatusLabel(
  status: OrderState,
  payment: OrderPaymentState,
): StatusLabel {
  if (status === "cancelled") return { text: "Cancelled", tone: "neutral" };
  if (status === "completed" && payment === "paid") {
    return { text: "Completed", tone: "success" };
  }
  return PAYMENT_LABELS[payment];
}

const SHIPMENT_LABELS: Record<ShipmentStatus, string> = {
  CREATED: "Shipment created",
  LABEL_CREATED: "Label created",
  IN_TRANSIT: "In transit",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  DELIVERY_FAILED: "Delivery attempt failed",
  RETURNED: "Returned to sender",
  CANCELLED: "Shipment cancelled",
};

export function shipmentStatusLabel(status: ShipmentStatus): string {
  return SHIPMENT_LABELS[status];
}

/** What the delivery section says when there is no shipment to show. */
export function deliveryMessage(
  delivery: OrderDelivery,
  payment: OrderPaymentState,
): string | null {
  switch (delivery.state) {
    case "not_requested":
      return payment === "failed" || payment === "cancelled"
        ? "This order will not be shipped because its payment did not go through."
        : "Your order is shipped once Accounting has approved the payment.";
    case "preparing":
      return "Preparing your shipment. Tracking details appear here once it is on its way.";
    case "unavailable":
      return "Delivery status is unavailable right now. Please try again later.";
    case "shipped":
      return null;
  }
}

/** "Stoneware mug", "Stoneware mug and 2 more items" */
export function itemsSummary(
  firstItemName: string | null,
  itemCount: number,
): string {
  if (!firstItemName) return `${itemCount} item${itemCount === 1 ? "" : "s"}`;
  const others = itemCount - 1;
  return others > 0
    ? `${firstItemName} and ${others} more item${others === 1 ? "" : "s"}`
    : firstItemName;
}
