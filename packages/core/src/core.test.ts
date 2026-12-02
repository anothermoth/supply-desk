import { describe, expect, it } from "vitest";
import { bestOffer, cartCount, cartReducer, cartTotalCents, createApi, formatCents, ApiError, type Product } from "./index";

const product: Product = {
  id: 1, sku: "G1", name: "Gloves", brand: "K", category: "Exam", description: "", best_price_cents: 900,
  offers: [
    { id: 10, vendor: "B", unit_price_cents: 900, in_stock: true },
    { id: 11, vendor: "A", unit_price_cents: 900, in_stock: true },
    { id: 12, vendor: "C", unit_price_cents: 100, in_stock: false },
  ],
};

describe("money", () => {
  it("formats integer cents", () => {
    expect(formatCents(0)).toBe("$0.00");
    expect(formatCents(5)).toBe("$0.05");
    expect(formatCents(123456)).toBe("$1,234.56");
    expect(formatCents(-250)).toBe("-$2.50");
  });
});

describe("cart", () => {
  const offer = product.offers[0]!;
  it("adds, merges, and totals", () => {
    let c = cartReducer({}, { type: "add", product, offer });
    c = cartReducer(c, { type: "add", product, offer, quantity: 2 });
    expect(cartCount(c)).toBe(3);
    expect(cartTotalCents(c)).toBe(2700);
  });
  it("ignores out-of-stock offers", () => {
    expect(cartReducer({}, { type: "add", product, offer: product.offers[2]! })).toEqual({});
  });
  it("caps quantity and removes at zero", () => {
    let c = cartReducer({}, { type: "add", product, offer, quantity: 5000 });
    expect(cartCount(c)).toBe(999);
    c = cartReducer(c, { type: "setQuantity", offerId: offer.id, quantity: 0 });
    expect(c).toEqual({});
  });
  it("picks the cheapest in-stock offer with a stable tiebreak", () => {
    expect(bestOffer(product)?.vendor).toBe("A");
  });
});

describe("api client", () => {
  it("sends the idempotency key and maps errors", async () => {
    const seen: RequestInit[] = [];
    const api = createApi(async (_u, init) => { seen.push(init ?? {}); return new Response(JSON.stringify({ detail: "no" }), { status: 409 }); });
    await expect(api.placeOrder([], "key-1")).rejects.toMatchObject({ status: 409 } satisfies Partial<ApiError>);
    expect((seen[0]!.headers as Record<string, string>)["Idempotency-Key"]).toBe("key-1");
  });
});
