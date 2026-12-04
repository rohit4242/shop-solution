import "server-only";
import { resolveShopCustomer } from "@/features/admin-identity/server";
import { db } from "@/server/db";
import type { OrderSummary } from "../../types/order-history";
import { orderSummarySelect, toOrderSummary } from "../../utils/order-rows";

export type OrderListResult =
  | { kind: "ok"; orders: OrderSummary[] }
  | { kind: "unauthenticated" }
  | { kind: "unavailable" };

/** Most orders the list shows at once. */
const LIST_LIMIT = 50;

/**
 * The signed-in customer's orders, newest first. A signed-in user without a
 * Customer row has no orders: reading never creates one.
 */
export async function listMyOrders(headers: Headers): Promise<OrderListResult> {
  const who = await resolveShopCustomer(headers);
  if (who.kind === "anonymous") return { kind: "unauthenticated" };
  if (who.kind === "unavailable") return { kind: "unavailable" };
  if (!who.customerId) return { kind: "ok", orders: [] };
  try {
    const rows = await db.order.findMany({
      where: { customerId: who.customerId },
      orderBy: { placedAt: "desc" },
      take: LIST_LIMIT,
      select: orderSummarySelect,
    });
    return { kind: "ok", orders: rows.map(toOrderSummary) };
  } catch {
    return { kind: "unavailable" };
  }
}
