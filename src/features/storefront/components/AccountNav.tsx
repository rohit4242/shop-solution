/**
 * AccountNav — the side navigation of the customer account pages
 * (/account/profile, /account/orders). `active` marks the current page.
 * Support is CRM's page; Log out ends the Better Auth session.
 */

import Link from "next/link";
import { SignOutButton } from "@/features/admin-identity";
import { ROUTES } from "@/features/storefront/utils/routes";

function NavIcon({ paths }: { paths: string[] }) {
  return (
    <svg
      aria-hidden="true"
      className="storefront-account__nav-icon"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

const NAV_ICONS = {
  account: ["M20 21a8 8 0 0 0-16 0", "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"],
  support: ["M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"],
  orders: [
    "M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z",
    "m3.3 7 8.7 5 8.7-5",
    "M12 22V12",
  ],
  logout: [
    "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4",
    "m16 17 5-5-5-5",
    "M21 12H9",
  ],
};

function NavLink({
  href,
  icon,
  label,
  active,
}: {
  href: string;
  icon: string[];
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={
        active
          ? "storefront-account__nav-link storefront-account__nav-link--active"
          : "storefront-account__nav-link"
      }
    >
      <NavIcon paths={icon} />
      <span>{label}</span>
    </Link>
  );
}

export default function AccountNav({
  active,
}: {
  active: "account" | "orders";
}) {
  return (
    <nav aria-label="Account navigation" className="storefront-account__nav">
      <NavLink
        href={ROUTES.account}
        icon={NAV_ICONS.account}
        label="My account"
        active={active === "account"}
      />
      <NavLink
        href={ROUTES.messages}
        icon={NAV_ICONS.support}
        label="Support"
        active={false}
      />
      <NavLink
        href={ROUTES.orders}
        icon={NAV_ICONS.orders}
        label="Orders"
        active={active === "orders"}
      />
      <span aria-hidden="true" className="storefront-account__nav-divider" />
      <SignOutButton
        variant="ghost"
        redirectTo="/"
        className="storefront-account__nav-link storefront-account__nav-logout"
      >
        <NavIcon paths={NAV_ICONS.logout} />
        <span>Log out</span>
      </SignOutButton>
    </nav>
  );
}
