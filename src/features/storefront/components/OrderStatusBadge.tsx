/**
 * OrderStatusBadge — a short status label with a tone colour. The text always
 * carries the meaning (colour is only a hint, DESIGN.md).
 */

import type { StatusLabel } from "@/features/storefront/utils/order-display";

const TONES: Record<
  StatusLabel["tone"],
  { color: string; background: string }
> = {
  success: {
    color: "var(--color-success)",
    background: "var(--color-success-subtle)",
  },
  // Darker than --color-warning so small text keeps WCAG AA contrast.
  warning: { color: "#B45309", background: "var(--color-warning-subtle)" },
  error: {
    color: "var(--color-error)",
    background: "var(--color-error-subtle)",
  },
  neutral: {
    color: "var(--color-text-muted)",
    background: "var(--color-neutral-100)",
  },
};

export default function OrderStatusBadge({ label }: { label: StatusLabel }) {
  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 text-xs font-semibold"
      style={{ ...TONES[label.tone], borderRadius: "var(--radius)" }}
    >
      {label.text}
    </span>
  );
}
