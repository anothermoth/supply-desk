import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createApi, type Product } from "@sd/core";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiProvider } from "./ApiContext";
import { App } from "./App";

const mk = (id: number, name: string, price: number | null): Product => ({
  id, sku: `SKU${id}`, name, brand: "K", category: "Exam supplies", description: "",
  best_price_cents: price,
  offers: price === null ? [{ id: id * 10, vendor: "Atlas", unit_price_cents: 500, in_stock: false }]
    : [{ id: id * 10, vendor: "Atlas", unit_price_cents: price + 100, in_stock: true }, { id: id * 10 + 1, vendor: "Harbor", unit_price_cents: price, in_stock: true }],
});
const CATALOG = [mk(1, "Nitrile gloves", 900), mk(2, "Gauze sponges", null), mk(3, "Syringe", 250)];

let calls: { url: string; init?: RequestInit }[];
let orderStatus: number;

function fakeFetch(url: string, init?: RequestInit): Promise<Response> {
  calls.push({ url, init });
  const json = (b: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(b), { status }));
  if (url.startsWith("/api/categories/")) return json(["Exam supplies"]);
  if (url.startsWith("/api/orders/")) {
    return orderStatus === 201 ? json({ id: 42, created_at: "", total_cents: 0, lines: [] }, 201) : json({ detail: "boom" }, orderStatus);
  }
  const q = new URL(url, "http://x").searchParams.get("q") ?? "";
  const results = CATALOG.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
  return json({ count: results.length, next: null, previous: null, results });
}

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const api = createApi(fakeFetch);
  return render(<QueryClientProvider client={client}><ApiProvider api={api}><App /></ApiProvider></QueryClientProvider>);
}

beforeEach(() => { calls = []; orderStatus = 201; localStorage.clear(); });
afterEach(() => vi.useRealTimers());

describe("catalog", () => {
  it("shows best in-stock price and disables add when nothing is in stock", async () => {
    setup();
    expect(await screen.findByText("$9.00 from Harbor")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Gauze sponges to cart" })).toBeDisabled();
    expect(screen.getByText("3 products")).toBeInTheDocument();
  });

  it("debounces search into one request", async () => {
    setup();
    await screen.findByText("3 products");
    const before = calls.filter((c) => c.url.includes("/products/")).length;
    await userEvent.type(screen.getByLabelText("Search products"), "syr");
    await screen.findByText("1 products");
    const after = calls.filter((c) => c.url.includes("/products/")).length;
    expect(after - before).toBe(1);
  });

  it("has no axe violations", async () => {
    const { container } = setup();
    await screen.findByText("3 products");
    expect(await axe(container, { rules: { "color-contrast": { enabled: false } } })).toHaveNoViolations();
  });
});

describe("cart and checkout", () => {
  it("adds items, totals them, and persists across reloads", async () => {
    const first = setup();
    await userEvent.click(await screen.findByRole("button", { name: "Add Nitrile gloves to cart" }));
    await userEvent.click(screen.getByRole("button", { name: "Add Nitrile gloves to cart" }));
    expect(screen.getByRole("heading", { name: "Cart (2)" })).toBeInTheDocument();
    expect(screen.getByText("Total $18.00")).toBeInTheDocument();
    first.unmount();
    setup();
    expect(await screen.findByRole("heading", { name: "Cart (2)" })).toBeInTheDocument();
  });

  it("places an order with an idempotency key and clears the cart", async () => {
    setup();
    await userEvent.click(await screen.findByRole("button", { name: "Add Syringe to cart" }));
    await userEvent.click(screen.getByRole("button", { name: "Place order" }));
    expect(await screen.findByText("Order #42 placed.")).toBeInTheDocument();
    expect(screen.getByText("Your cart is empty.")).toBeInTheDocument();
    const post = calls.find((c) => c.url === "/api/orders/")!;
    expect((post.init!.headers as Record<string, string>)["Idempotency-Key"]).toMatch(/[0-9a-f-]{36}/);
  });

  it("reuses the same idempotency key when a failed checkout is retried", async () => {
    setup();
    await userEvent.click(await screen.findByRole("button", { name: "Add Syringe to cart" }));
    orderStatus = 500;
    await userEvent.click(screen.getByRole("button", { name: "Place order" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("retry safely");
    expect(screen.getByRole("heading", { name: "Cart (1)" })).toBeInTheDocument(); // cart kept
    orderStatus = 201;
    await userEvent.click(screen.getByRole("button", { name: "Place order" }));
    await screen.findByText("Order #42 placed.");
    const keys = calls.filter((c) => c.url === "/api/orders/").map((c) => (c.init!.headers as Record<string, string>)["Idempotency-Key"]);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
  });
});
