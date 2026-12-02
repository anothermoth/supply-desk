import type { Order, Page, Product, ProductQuery } from "./types";
import type { CartItem } from "./cart";

export type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

export class ApiError extends Error {
  constructor(public status: number, public body: unknown) {
    super(`API ${status}`);
  }
}

/** Typed client over an injected fetch, so web, React Native, and tests all share it. */
export function createApi(fetcher: Fetcher, base = "/api") {
  async function call<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetcher(`${base}${path}`, init);
    const body: unknown = await res.json().catch(() => null);
    if (!res.ok) throw new ApiError(res.status, body);
    return body as T;
  }
  return {
    products(query: ProductQuery, page: number, signal?: AbortSignal) {
      const p = new URLSearchParams({ page: String(page) });
      if (query.q) p.set("q", query.q);
      if (query.category) p.set("category", query.category);
      return call<Page<Product>>(`/products/?${p}`, { signal });
    },
    categories: () => call<string[]>("/categories/"),
    placeOrder(items: CartItem[], idempotencyKey: string) {
      return call<Order>("/orders/", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
        body: JSON.stringify({ lines: items.map((i) => ({ offer_id: i.offerId, quantity: i.quantity })) }),
      });
    },
  };
}
export type Api = ReturnType<typeof createApi>;

export const queryKeys = {
  products: (q: ProductQuery) => ["products", q] as const,
  categories: ["categories"] as const,
};
