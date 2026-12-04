import { describe, expect, it } from "vitest";
import { paymentState, toOrderSummary } from "../utils/order-rows";
import {
  deliveryMessage,
  formatMinor,
  formatOrderDate,
  itemsSummary,
  orderStatusLabel,
} from "../utils/order-display";

describe("order rows", () => {
  it("takes the latest payment's state, pending without one", () => {
    expect(paymentState([{ status: "CONFIRMED" }])).toBe("paid");
    expect(paymentState([{ status: "FAILED" }])).toBe("failed");
    expect(paymentState([])).toBe("pending");
  });

  it("summarises an order", () => {
    expect(
      toOrderSummary({
        id: "O-123456",
        placedAt: new Date("2026-12-03T10:00:00.000Z"),
        status: "PLACED",
        currency: "EUR",
        grandTotalMinor: 5990,
        lines: [
          { productName: "Stoneware mug", quantity: 2 },
          { productName: "Plate", quantity: 1 },
        ],
        payments: [{ status: "PENDING", providerReference: "PAY-1" }],
      }),
    ).toEqual({
      orderId: "O-123456",
      placedAt: "2026-12-03T10:00:00.000Z",
      status: "placed",
      payment: "pending",
      currency: "EUR",
      grandTotalMinor: 5990,
      itemCount: 3,
      firstItemName: "Stoneware mug",
    });
  });
});

describe("order wording", () => {
  it("says what the payment state means", () => {
    expect(orderStatusLabel("placed", "pending")).toEqual({
      text: "Pending Accounting approval",
      tone: "warning",
    });
    expect(orderStatusLabel("placed", "paid").text).toBe("Paid");
    expect(orderStatusLabel("placed", "failed").text).toBe("Payment rejected");
    expect(orderStatusLabel("cancelled", "paid").text).toBe("Cancelled");
  });

  it("explains a missing shipment", () => {
    expect(deliveryMessage({ state: "not_requested" }, "pending")).toMatch(
      /once Accounting has approved/,
    );
    expect(deliveryMessage({ state: "not_requested" }, "failed")).toMatch(
      /will not be shipped/,
    );
    expect(deliveryMessage({ state: "preparing" }, "paid")).toMatch(
      /Preparing/,
    );
    expect(deliveryMessage({ state: "unavailable" }, "paid")).toMatch(
      /unavailable/,
    );
  });

  it("formats money, dates and items", () => {
    expect(formatMinor(5990)).toBe("€59.90");
    expect(formatOrderDate("2026-12-03T10:05:00.000Z")).toBe(
      "3 Dec 2026, 11:05",
    );
    expect(itemsSummary("Stoneware mug", 1)).toBe("Stoneware mug");
    expect(itemsSummary("Stoneware mug", 3)).toBe(
      "Stoneware mug and 2 more items",
    );
  });
});
