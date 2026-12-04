/**
 * Order not found — an unknown order ID, or an order of another customer
 * (both look the same, so order IDs are not revealed).
 */

import Link from "next/link";
import AccountNav from "@/features/storefront/components/AccountNav";
import { ROUTES } from "@/features/storefront/utils/routes";

export default function OrderNotFound() {
  return (
    <div className="storefront-account">
      <div className="storefront-account__shell">
        <AccountNav active="orders" />
        <div className="storefront-account__content card p-6 flex flex-col items-start gap-3">
          <h1
            className="text-xl font-bold"
            style={{ color: "var(--color-text-main)" }}
          >
            Order not found
          </h1>
          <p style={{ color: "var(--color-text-muted)" }}>
            We could not find this order in your account.
          </p>
          <Link href={ROUTES.orders} className="btn btn-primary">
            See your orders
          </Link>
        </div>
      </div>
    </div>
  );
}
