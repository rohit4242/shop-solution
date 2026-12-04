import "server-only";
import { z } from "zod";
import { db } from "@/server/db";
import type { CustomerOrderSummary } from "../../types/order-history";
import { orderDetailSelect, toOrderDetail } from "../../utils/order-rows";

/** Canonical Customer IDs: no whitespace, at most 64 characters. */
const customerIdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);

/** Most orders returned to CRM at once. */
const LIST_LIMIT = 100;

/**
 * CRM's read (its proposal `GET /api/v1/customers/{customerId}/orders`, here
 * as an in-app call): the customer's orders with their lines, newest first.
 *
 * Does no authorization itself: the caller (CRM's support service) must
 * already have checked that the actor may see this customer. Throws when the
 * database cannot be read; an unknown or malformed customer has no orders.
 */
export async function listCustomerOrderSummaries(
  customerId: string,
): Promise<CustomerOrderSummary[]> {
  const parsed = customerIdSchema.safeParse(customerId);
  if (!parsed.success) return [];
  const rows = await db.order.findMany({
    where: { customerId: parsed.data },
    orderBy: { placedAt: "desc" },
    take: LIST_LIMIT,
    select: orderDetailSelect,
  });
  return rows.map(toOrderDetail).map((order) => ({
    orderId: order.orderId,
    customerId: parsed.data,
    placedAt: order.placedAt,
    items: order.lines.map((line) => ({
      offerItemId: line.offerItemId,
      productName: line.productName,
      variantLabel: line.variantLabel,
      quantity: line.quantity,
      unitPriceMinor: line.unitPriceMinor,
      totalMinor: line.totalMinor,
    })),
    total: order.grandTotalMinor / 100,
    totalMinor: order.grandTotalMinor,
    currency: order.currency,
  }));
}
