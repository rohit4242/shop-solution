import "server-only";
import { z } from "zod";
import { resolveShopCustomer } from "@/features/admin-identity/server";
import { getInvoiceForOrder } from "@/features/accounting/server";
import { db } from "@/server/db";
import type {
  OrderDelivery,
  OrderDetail,
  OrderInvoiceView,
} from "../../types/order-history";
import { orderDetailSelect, toOrderDetail } from "../../utils/order-rows";
import { getOrderDelivery } from "./get-order-delivery";

/** Order IDs as stored: no whitespace, at most 64 characters (e.g. O-123456). */
const orderIdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);

export type OrderPageResult =
  | {
      kind: "ok";
      order: OrderDetail;
      invoice: OrderInvoiceView | null;
      delivery: OrderDelivery;
    }
  | { kind: "unauthenticated" }
  | { kind: "not_found" }
  | { kind: "unavailable" };

/** The invoice Accounting issued for the order; null when there is none or it cannot be read. */
async function invoiceOf(orderId: string): Promise<OrderInvoiceView | null> {
  try {
    const result = await getInvoiceForOrder(orderId);
    return result.ok
      ? { invoiceId: result.data.invoiceId, issuedAt: result.data.issuedAt }
      : null;
  } catch {
    return null;
  }
}

/**
 * One order of the signed-in customer with its invoice and delivery. The
 * query is scoped to the customer, so another customer's order answers
 * `not_found`, like an unknown ID. The shipment is only asked for once
 * Accounting has approved the payment.
 */
export async function getMyOrder(
  headers: Headers,
  orderId: string,
): Promise<OrderPageResult> {
  const who = await resolveShopCustomer(headers);
  if (who.kind === "anonymous") return { kind: "unauthenticated" };
  if (who.kind === "unavailable") return { kind: "unavailable" };
  const parsed = orderIdSchema.safeParse(orderId);
  if (!who.customerId || !parsed.success) return { kind: "not_found" };

  let order: OrderDetail | null;
  try {
    const row = await db.order.findFirst({
      where: { id: parsed.data, customerId: who.customerId },
      select: orderDetailSelect,
    });
    order = row ? toOrderDetail(row) : null;
  } catch {
    return { kind: "unavailable" };
  }
  if (!order) return { kind: "not_found" };

  const [invoice, delivery] = await Promise.all([
    invoiceOf(order.orderId),
    order.payment === "paid"
      ? getOrderDelivery(order.orderId)
      : Promise.resolve<OrderDelivery>({ state: "not_requested" }),
  ]);
  return { kind: "ok", order, invoice, delivery };
}
