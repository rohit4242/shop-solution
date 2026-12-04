/**
 * My orders — /account/orders
 *
 * The signed-in customer's orders saved at checkout, newest first, with their
 * payment state (Accounting approves or rejects each payment). Visitors are
 * sent to the login page and back. Data: listMyOrders (Storefront server).
 */

import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { listMyOrders } from "@/features/storefront/server";
import AccountNav from "@/features/storefront/components/AccountNav";
import OrderStatusBadge from "@/features/storefront/components/OrderStatusBadge";
import {
  formatMinor,
  formatOrderDate,
  itemsSummary,
  orderStatusLabel,
} from "@/features/storefront/utils/order-display";
import {
  ROUTES,
  loginWithReturn,
  orderUrl,
} from "@/features/storefront/utils/routes";

export const metadata: Metadata = {
  title: "My orders · Storefront",
  description: "Your orders, their payment and delivery.",
};

export default async function MyOrdersPage() {
  const result = await listMyOrders(await headers());
  if (result.kind === "unauthenticated")
    redirect(loginWithReturn(ROUTES.orders));

  return (
    <div className="storefront-account">
      <div className="storefront-account__shell">
        <AccountNav active="orders" />

        <div className="storefront-account__content flex flex-col gap-4">
          <h1
            className="text-2xl font-bold"
            style={{ color: "var(--color-text-main)" }}
          >
            My orders
          </h1>

          {result.kind === "unavailable" && (
            <p
              role="alert"
              className="card p-4 text-sm"
              style={{ color: "var(--color-error)" }}
            >
              Your orders could not be loaded right now. Please try again later.
            </p>
          )}

          {result.kind === "ok" && result.orders.length === 0 && (
            <div className="card p-6 flex flex-col items-start gap-3">
              <p style={{ color: "var(--color-text-main)" }}>
                You have not placed any orders yet.
              </p>
              <Link href={ROUTES.catalogue} className="btn btn-primary">
                Start shopping
              </Link>
            </div>
          )}

          {result.kind === "ok" && result.orders.length > 0 && (
            <ul className="flex flex-col gap-3">
              {result.orders.map((order) => (
                <li
                  key={order.orderId}
                  className="card p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <p className="flex flex-wrap items-center gap-2">
                      <span
                        className="font-semibold"
                        style={{ color: "var(--color-text-main)" }}
                      >
                        Order {order.orderId}
                      </span>
                      <OrderStatusBadge
                        label={orderStatusLabel(order.status, order.payment)}
                      />
                    </p>
                    <p
                      className="text-sm"
                      style={{ color: "var(--color-text-muted)" }}
                    >
                      Placed {formatOrderDate(order.placedAt)} ·{" "}
                      {itemsSummary(order.firstItemName, order.itemCount)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span
                      className="font-semibold tabular-nums"
                      style={{ color: "var(--color-text-main)" }}
                    >
                      {formatMinor(order.grandTotalMinor)}
                    </span>
                    <Link
                      href={orderUrl(order.orderId)}
                      className="btn btn-secondary"
                      aria-label={`View order ${order.orderId}`}
                    >
                      View order
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
