/**
 * One order — /account/orders/[orderId]
 *
 * What the signed-in customer bought (lines and totals as saved at checkout),
 * where it goes, its payment (Accounting approves or rejects it), its invoice
 * (Accounting) and its delivery (Logistics, asked once the payment is
 * approved). Another customer's order shows "not found", like an unknown ID.
 * Data: getMyOrder (Storefront server).
 */

import type { Metadata } from "next";
import { Fragment } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getMyOrder } from "@/features/storefront/server";
import AccountNav from "@/features/storefront/components/AccountNav";
import OrderStatusBadge from "@/features/storefront/components/OrderStatusBadge";
import type {
  OrderDelivery,
  OrderDetail,
} from "@/features/storefront/types/order-history";
import {
  deliveryMessage,
  formatMinor,
  formatOrderDate,
  orderStatusLabel,
  shipmentStatusLabel,
} from "@/features/storefront/utils/order-display";
import {
  ROUTES,
  loginWithReturn,
  orderUrl,
  productUrl,
} from "@/features/storefront/utils/routes";

type PageProps = { params: Promise<{ orderId: string }> };

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { orderId } = await props.params;
  return { title: `Order ${decodeURIComponent(orderId)} · Storefront` };
}

export default async function OrderPage(props: PageProps) {
  const orderId = decodeURIComponent((await props.params).orderId);
  const result = await getMyOrder(await headers(), orderId);
  if (result.kind === "unauthenticated") {
    redirect(loginWithReturn(orderUrl(orderId)));
  }
  if (result.kind === "not_found") notFound();

  return (
    <div className="storefront-account">
      <div className="storefront-account__shell">
        <AccountNav active="orders" />

        <div className="storefront-account__content flex flex-col gap-4">
          <Link
            href={ROUTES.orders}
            className="text-sm font-medium"
            style={{ color: "var(--color-primary)" }}
          >
            ← All orders
          </Link>

          {result.kind === "unavailable" ? (
            <p
              role="alert"
              className="card p-4 text-sm"
              style={{ color: "var(--color-error)" }}
            >
              This order could not be loaded right now. Please try again later.
            </p>
          ) : (
            <OrderView
              order={result.order}
              invoiceId={result.invoice?.invoiceId ?? null}
              delivery={result.delivery}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function OrderView({
  order,
  invoiceId,
  delivery,
}: {
  order: OrderDetail;
  invoiceId: string | null;
  delivery: OrderDelivery;
}) {
  const muted = { color: "var(--color-text-muted)" };
  const main = { color: "var(--color-text-main)" };

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1
          className="text-2xl font-bold flex flex-wrap items-center gap-3"
          style={main}
        >
          Order {order.orderId}
          <OrderStatusBadge
            label={orderStatusLabel(order.status, order.payment)}
          />
        </h1>
        <p className="text-sm" style={muted}>
          Placed {formatOrderDate(order.placedAt)}
        </p>
      </header>

      <section aria-labelledby="order-items" className="card p-4">
        <h2 id="order-items" className="font-semibold mb-3" style={main}>
          Items
        </h2>
        <ul className="divide-y">
          {order.lines.map((line) => (
            <li
              key={line.orderLineId}
              className="py-3 flex flex-wrap justify-between gap-3"
            >
              <div className="min-w-0">
                <Link
                  href={productUrl(line.productId)}
                  className="font-medium"
                  style={main}
                >
                  {line.productName}
                </Link>
                {line.variantLabel && line.variantLabel !== "Default" && (
                  <p className="text-xs" style={muted}>
                    {line.variantLabel}
                  </p>
                )}
                <p className="text-xs" style={muted}>
                  {line.quantity} × {formatMinor(line.unitPriceMinor)}
                </p>
              </div>
              <span className="font-medium tabular-nums" style={main}>
                {formatMinor(line.totalMinor)}
              </span>
            </li>
          ))}
        </ul>

        <dl className="mt-3 pt-3 border-t grid grid-cols-[1fr_auto] gap-y-1 text-sm">
          <dt style={muted}>Subtotal</dt>
          <dd className="tabular-nums text-right" style={main}>
            {formatMinor(order.itemsSubtotalMinor)}
          </dd>
          {order.discounts.map((discount) => (
            <Fragment key={discount.label}>
              <dt style={muted}>Discount ({discount.label})</dt>
              <dd
                className="tabular-nums text-right"
                style={{ color: "var(--color-success)" }}
              >
                −{formatMinor(discount.amountMinor)}
              </dd>
            </Fragment>
          ))}
          <dt style={muted}>
            Shipping ({order.shippingMethod.name},{" "}
            {order.shippingMethod.carrierCode})
          </dt>
          <dd className="tabular-nums text-right" style={main}>
            {order.shippingMinor === 0
              ? "Free"
              : formatMinor(order.shippingMinor)}
          </dd>
          <dt className="font-semibold" style={main}>
            Total
          </dt>
          <dd className="tabular-nums text-right font-semibold" style={main}>
            {formatMinor(order.grandTotalMinor)}
          </dd>
          <dt className="text-xs" style={muted}>
            Includes VAT
          </dt>
          <dd className="tabular-nums text-right text-xs" style={muted}>
            {formatMinor(order.taxTotalMinor)}
          </dd>
        </dl>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section aria-labelledby="order-payment" className="card p-4">
          <h2 id="order-payment" className="font-semibold mb-2" style={main}>
            Payment
          </h2>
          <p className="text-sm" style={main}>
            {orderStatusLabel("placed", order.payment).text}
          </p>
          {order.paymentReference && (
            <p className="text-xs mt-1" style={muted}>
              Reference {order.paymentReference}
            </p>
          )}
          <p className="text-xs mt-1" style={muted}>
            {invoiceId ? `Invoice ${invoiceId}` : "No invoice yet"}
          </p>
        </section>

        <section aria-labelledby="order-address" className="card p-4">
          <h2 id="order-address" className="font-semibold mb-2" style={main}>
            Delivery address
          </h2>
          {order.deliveryAddress ? (
            <address className="text-sm not-italic" style={main}>
              {order.deliveryAddress.recipientName}
              <br />
              {order.deliveryAddress.street}
              <br />
              {order.deliveryAddress.postalCode} {order.deliveryAddress.city},{" "}
              {order.deliveryAddress.country}
            </address>
          ) : (
            <p className="text-sm" style={muted}>
              No address saved.
            </p>
          )}
        </section>
      </div>

      <section aria-labelledby="order-delivery" className="card p-4">
        <h2 id="order-delivery" className="font-semibold mb-2" style={main}>
          Delivery
        </h2>
        {delivery.state === "shipped" ? (
          <div className="flex flex-col gap-2 text-sm">
            <p style={main}>
              <span className="font-semibold">
                {shipmentStatusLabel(delivery.shipment.status)}
              </span>{" "}
              · {delivery.shipment.carrierCode}, tracking number{" "}
              <span className="tabular-nums">
                {delivery.shipment.trackingNumber}
              </span>
            </p>
            {delivery.events === null ? (
              <p className="text-xs" style={muted}>
                The shipment history is unavailable right now.
              </p>
            ) : delivery.events.length > 0 ? (
              <ol className="flex flex-col gap-1">
                {delivery.events.map((event) => (
                  <li
                    key={`${event.status}-${event.updatedAt}`}
                    className="text-xs"
                    style={muted}
                  >
                    {formatOrderDate(event.updatedAt)} —{" "}
                    {shipmentStatusLabel(event.status)}
                  </li>
                ))}
              </ol>
            ) : null}
          </div>
        ) : (
          <p className="text-sm" style={muted}>
            {deliveryMessage(delivery, order.payment)}
          </p>
        )}
      </section>
    </>
  );
}
