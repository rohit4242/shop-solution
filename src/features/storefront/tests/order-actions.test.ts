import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  db: { order: { findMany: vi.fn(), findFirst: vi.fn() } },
  resolveShopCustomer: vi.fn(),
  getInvoiceForOrder: vi.fn(),
  getOrderDelivery: vi.fn(),
}));

vi.mock("@/server/db", () => ({ db: mocks.db }));
vi.mock("@/features/admin-identity/server", () => ({
  resolveShopCustomer: mocks.resolveShopCustomer,
}));
vi.mock("@/features/accounting/server", () => ({
  getInvoiceForOrder: mocks.getInvoiceForOrder,
}));
vi.mock("../server/actions/get-order-delivery", () => ({
  getOrderDelivery: mocks.getOrderDelivery,
}));

import { getMyOrder } from "../server/actions/get-my-order";
import { listCustomerOrderSummaries } from "../server/actions/list-customer-order-summaries";
import { listMyOrders } from "../server/actions/list-my-orders";

/** An order row as the detail select returns it. */
function row(paymentStatus = "PENDING") {
  return {
    id: "O-123456",
    placedAt: new Date("2026-12-03T10:00:00.000Z"),
    status: "PLACED",
    currency: "EUR",
    grandTotalMinor: 5990,
    itemsSubtotalMinor: 5990,
    shippingMinor: 0,
    discountTotalMinor: 0,
    taxTotalMinor: 956,
    shippingMethod: { id: "STANDARD", name: "Standard", carrierCode: "DHL" },
    deliveryAddress: null,
    discounts: [],
    payments: [{ status: paymentStatus, providerReference: "PAY-1" }],
    lines: [
      {
        id: "line-1",
        offerItemId: "item-1",
        offerItem: { productId: "prod-1" },
        productName: "Stoneware mug",
        variantLabel: "M / Blue",
        quantity: 2,
        unitPriceMinor: 2995,
        totalMinor: 5990,
      },
    ],
  };
}

const signedIn = (customerId: string | null = "cust-1") => ({
  kind: "authenticated",
  actor: { userId: "user-1", emailVerified: true },
  customerId,
});

beforeEach(() => {
  vi.resetAllMocks();
  mocks.resolveShopCustomer.mockResolvedValue(signedIn());
  mocks.getInvoiceForOrder.mockResolvedValue({
    ok: false,
    status: 404,
    code: "NOT_FOUND",
    message: "No invoice.",
  });
  mocks.getOrderDelivery.mockResolvedValue({ state: "preparing" });
});

describe("listMyOrders", () => {
  it("lists only the signed-in customer's orders, newest first", async () => {
    mocks.db.order.findMany.mockResolvedValue([row()]);
    const result = await listMyOrders(new Headers());
    expect(result).toMatchObject({
      kind: "ok",
      orders: [{ orderId: "O-123456", payment: "pending", itemCount: 2 }],
    });
    expect(mocks.db.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { customerId: "cust-1" },
        orderBy: { placedAt: "desc" },
      }),
    );
  });

  it("sends visitors to the login page", async () => {
    mocks.resolveShopCustomer.mockResolvedValue({ kind: "anonymous" });
    expect(await listMyOrders(new Headers())).toEqual({
      kind: "unauthenticated",
    });
  });

  it("has no orders for an account without a customer, and reads nothing", async () => {
    mocks.resolveShopCustomer.mockResolvedValue(signedIn(null));
    expect(await listMyOrders(new Headers())).toEqual({
      kind: "ok",
      orders: [],
    });
    expect(mocks.db.order.findMany).not.toHaveBeenCalled();
  });

  it("reports the database being down", async () => {
    mocks.db.order.findMany.mockRejectedValue(new Error("down"));
    expect(await listMyOrders(new Headers())).toEqual({ kind: "unavailable" });
  });
});

describe("getMyOrder", () => {
  it("reads only within the signed-in customer's orders", async () => {
    mocks.db.order.findFirst.mockResolvedValue(row());
    await getMyOrder(new Headers(), "O-123456");
    expect(mocks.db.order.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "O-123456", customerId: "cust-1" },
      }),
    );
  });

  it("answers not_found for another customer's order, like an unknown one", async () => {
    mocks.db.order.findFirst.mockResolvedValue(null);
    expect(await getMyOrder(new Headers(), "O-999999")).toEqual({
      kind: "not_found",
    });
  });

  it("answers not_found for a malformed ID without reading", async () => {
    expect(await getMyOrder(new Headers(), "../x y")).toEqual({
      kind: "not_found",
    });
    expect(mocks.db.order.findFirst).not.toHaveBeenCalled();
  });

  it("does not ask Logistics before the payment is approved", async () => {
    mocks.db.order.findFirst.mockResolvedValue(row("PENDING"));
    expect(await getMyOrder(new Headers(), "O-123456")).toMatchObject({
      kind: "ok",
      invoice: null,
      delivery: { state: "not_requested" },
    });
    expect(mocks.getOrderDelivery).not.toHaveBeenCalled();
  });

  it("shows the invoice and asks Logistics once the order is paid", async () => {
    mocks.db.order.findFirst.mockResolvedValue(row("CONFIRMED"));
    mocks.getInvoiceForOrder.mockResolvedValue({
      ok: true,
      data: { invoiceId: "INV-123456", issuedAt: "2026-12-03T11:00:00.000Z" },
    });
    expect(await getMyOrder(new Headers(), "O-123456")).toMatchObject({
      kind: "ok",
      order: { payment: "paid" },
      invoice: { invoiceId: "INV-123456" },
      delivery: { state: "preparing" },
    });
    expect(mocks.getOrderDelivery).toHaveBeenCalledWith("O-123456");
  });

  it("still shows the order when the invoice cannot be read", async () => {
    mocks.db.order.findFirst.mockResolvedValue(row());
    mocks.getInvoiceForOrder.mockRejectedValue(new Error("x"));
    expect(await getMyOrder(new Headers(), "O-123456")).toMatchObject({
      kind: "ok",
      invoice: null,
    });
  });

  it("sends visitors to the login page", async () => {
    mocks.resolveShopCustomer.mockResolvedValue({ kind: "anonymous" });
    expect(await getMyOrder(new Headers(), "O-123456")).toEqual({
      kind: "unauthenticated",
    });
  });
});

describe("listCustomerOrderSummaries (CRM)", () => {
  it("returns CRM's proposed shape, total in currency units", async () => {
    mocks.db.order.findMany.mockResolvedValue([row()]);
    expect(await listCustomerOrderSummaries("cust-1")).toEqual([
      {
        orderId: "O-123456",
        customerId: "cust-1",
        placedAt: "2026-12-03T10:00:00.000Z",
        items: [
          {
            offerItemId: "item-1",
            productName: "Stoneware mug",
            variantLabel: "M / Blue",
            quantity: 2,
            unitPriceMinor: 2995,
            totalMinor: 5990,
          },
        ],
        total: 59.9,
        totalMinor: 5990,
        currency: "EUR",
      },
    ]);
    expect(mocks.db.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { customerId: "cust-1" } }),
    );
  });

  it("has no orders for a malformed customer ID", async () => {
    expect(await listCustomerOrderSummaries("a b")).toEqual([]);
    expect(mocks.db.order.findMany).not.toHaveBeenCalled();
  });

  it("lets a database failure through, so CRM can answer 503", async () => {
    mocks.db.order.findMany.mockRejectedValue(new Error("down"));
    await expect(listCustomerOrderSummaries("cust-1")).rejects.toThrow("down");
  });
});
