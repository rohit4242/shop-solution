import type { Prisma } from "@/generated/prisma/client";
import type {
  OrderDetail,
  OrderPaymentState,
  OrderState,
  OrderSummary,
} from "../types/order-history";

// The order rows the order actions read (Prisma selects) and how they become
// what the pages and CRM show. Pure: no database access here; the actions in
// server/actions/ run the queries, always scoped to one customer.

export const orderSummarySelect = {
  id: true,
  placedAt: true,
  status: true,
  currency: true,
  grandTotalMinor: true,
  lines: {
    orderBy: { id: "asc" },
    select: { productName: true, quantity: true },
  },
  payments: {
    orderBy: { createdAt: "desc" },
    take: 1,
    select: { status: true, providerReference: true },
  },
} as const satisfies Prisma.OrderSelect;

export const orderDetailSelect = {
  ...orderSummarySelect,
  itemsSubtotalMinor: true,
  shippingMinor: true,
  discountTotalMinor: true,
  taxTotalMinor: true,
  shippingMethod: { select: { id: true, name: true, carrierCode: true } },
  deliveryAddress: {
    select: {
      recipientName: true,
      street: true,
      postalCode: true,
      city: true,
      country: true,
    },
  },
  discounts: {
    where: { reversedAt: null },
    orderBy: { appliedAt: "asc" },
    select: { label: true, appliedMinor: true },
  },
  lines: {
    orderBy: { id: "asc" },
    select: {
      id: true,
      offerItemId: true,
      offerItem: { select: { productId: true } },
      productName: true,
      variantLabel: true,
      quantity: true,
      unitPriceMinor: true,
      totalMinor: true,
    },
  },
} as const satisfies Prisma.OrderSelect;

type SummaryRow = Prisma.OrderGetPayload<{ select: typeof orderSummarySelect }>;
type DetailRow = Prisma.OrderGetPayload<{ select: typeof orderDetailSelect }>;

const PAYMENT_STATES: Record<string, OrderPaymentState> = {
  PENDING: "pending",
  CONFIRMED: "paid",
  FAILED: "failed",
  CANCELLED: "cancelled",
};

/** The latest payment's state; `pending` when the order has no payment row. */
export function paymentState(
  payments: ReadonlyArray<{ status: string }>,
): OrderPaymentState {
  return PAYMENT_STATES[payments[0]?.status ?? "PENDING"] ?? "pending";
}

export function toOrderSummary(row: SummaryRow): OrderSummary {
  return {
    orderId: row.id,
    placedAt: row.placedAt.toISOString(),
    status: row.status.toLowerCase() as OrderState,
    payment: paymentState(row.payments),
    currency: row.currency,
    grandTotalMinor: row.grandTotalMinor,
    itemCount: row.lines.reduce((sum, line) => sum + line.quantity, 0),
    firstItemName: row.lines[0]?.productName ?? null,
  };
}

export function toOrderDetail(row: DetailRow): OrderDetail {
  return {
    ...toOrderSummary(row),
    lines: row.lines.map((line) => ({
      orderLineId: line.id,
      offerItemId: line.offerItemId,
      productId: line.offerItem.productId,
      productName: line.productName,
      variantLabel: line.variantLabel,
      quantity: line.quantity,
      unitPriceMinor: line.unitPriceMinor,
      totalMinor: line.totalMinor,
    })),
    itemsSubtotalMinor: row.itemsSubtotalMinor,
    shippingMinor: row.shippingMinor,
    discountTotalMinor: row.discountTotalMinor,
    taxTotalMinor: row.taxTotalMinor,
    shippingMethod: {
      code: row.shippingMethod.id,
      name: row.shippingMethod.name,
      carrierCode: row.shippingMethod.carrierCode,
    },
    deliveryAddress: row.deliveryAddress,
    discounts: row.discounts.map((discount) => ({
      label: discount.label,
      amountMinor: discount.appliedMinor,
    })),
    paymentReference: row.payments[0]?.providerReference ?? null,
  };
}
