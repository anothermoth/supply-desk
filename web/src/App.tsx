import { bestOffer, cartCount, cartItems, cartTotalCents, formatCents, type Product } from "@sd/core";
import { Badge, Button, TextField, VirtualList } from "@sd/ui";
import { memo, useMemo, useState } from "react";
import { useCart, useCategories, useCheckout, useDebounced, useProducts } from "./hooks";

const ROW_HEIGHT = 96;

const ProductRow = memo(function ProductRow({ product, onAdd }: { product: Product; onAdd: (p: Product) => void }) {
  const offer = bestOffer(product);
  return (
    <article style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, padding: "0 16px", height: ROW_HEIGHT }}>
      <div>
        <h3 style={{ margin: 0, fontSize: "1rem" }}>{product.name}</h3>
        <p style={{ margin: "4px 0" }}>{product.sku} · {product.category}</p>
        <Badge tone={offer ? "success" : "warning"}>{offer ? `${formatCents(offer.unit_price_cents)} from ${offer.vendor}` : "Out of stock everywhere"}</Badge>{" "}
        <Badge>{product.offers.length} vendors</Badge>
      </div>
      <Button disabled={!offer} onClick={() => onAdd(product)} aria-label={`Add ${product.name} to cart`}>Add</Button>
    </article>
  );
});

export function App() {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const debouncedQ = useDebounced(q, 250);
  const query = useMemo(() => ({ q: debouncedQ.trim(), category }), [debouncedQ, category]);
  const products = useProducts(query);
  const categories = useCategories();
  const [cart, dispatch] = useCart();
  const [confirmation, setConfirmation] = useState<number | null>(null);
  const checkout = useCheckout(() => dispatch({ type: "clear" }));

  const rows = useMemo(() => products.data?.pages.flatMap((p) => p.results) ?? [], [products.data]);
  const total = products.data?.pages[0]?.count ?? 0;
  const items = cartItems(cart);

  const add = (product: Product) => {
    const offer = bestOffer(product);
    if (offer) dispatch({ type: "add", product, offer });
  };

  return (
    <div style={{ fontFamily: "var(--sd-font)", color: "var(--sd-color-text)", maxWidth: 1100, margin: "0 auto", padding: 16 }}>
      <header><h1>Supply Desk</h1></header>
      <main style={{ display: "grid", gridTemplateColumns: "minmax(0, 2fr) minmax(260px, 1fr)", gap: 24 }}>
        <section aria-labelledby="catalog-h">
          <h2 id="catalog-h">Catalog</h2>
          <form role="search" onSubmit={(e) => e.preventDefault()} style={{ display: "flex", gap: 12, alignItems: "end", marginBottom: 12 }}>
            <TextField label="Search products" hint="Name, brand, or SKU" value={q} onChange={(e) => setQ(e.target.value)} />
            <div className="sd-field">
              <label htmlFor="cat">Category</label>
              <select id="cat" className="sd-input" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">All categories</option>
                {categories.data?.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </form>
          <p role="status" aria-live="polite">
            {products.isPending ? "Loading products…" : products.isError ? "Could not load products." : `${total.toLocaleString()} products`}
          </p>
          {products.isError && <Button variant="secondary" onClick={() => products.refetch()}>Try again</Button>}
          {rows.length > 0 && (
            <VirtualList label="Products" count={total} rowHeight={ROW_HEIGHT} height={480}
              onNearEnd={() => { if (products.hasNextPage && !products.isFetchingNextPage) void products.fetchNextPage(); }}
              renderRow={(i) => (rows[i] ? <ProductRow product={rows[i]} onAdd={add} /> : <p style={{ padding: 16 }}>Loading…</p>)} />
          )}
        </section>

        <aside aria-labelledby="cart-h">
          <h2 id="cart-h">Cart ({cartCount(cart)})</h2>
          {confirmation && <p role="status">Order #{confirmation} placed.</p>}
          {items.length === 0 ? <p>Your cart is empty.</p> : (
            <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 12 }}>
              {items.map((i) => (
                <li key={i.offerId}>
                  <strong>{i.name}</strong>
                  <div>{i.vendor} · {formatCents(i.unitPriceCents)}</div>
                  <TextField label={`Quantity for ${i.name}`} type="number" min={0} max={999} value={i.quantity}
                    onChange={(e) => dispatch({ type: "setQuantity", offerId: i.offerId, quantity: Number(e.target.value) })} />
                  <Button variant="secondary" onClick={() => dispatch({ type: "remove", offerId: i.offerId })} aria-label={`Remove ${i.name}`}>Remove</Button>
                </li>
              ))}
            </ul>
          )}
          <p><strong>Total {formatCents(cartTotalCents(cart))}</strong></p>
          <Button disabled={items.length === 0 || checkout.isPending}
            onClick={() => checkout.mutate(items, { onSuccess: (o) => setConfirmation(o.id) })}>
            {checkout.isPending ? "Placing order…" : "Place order"}
          </Button>
          {checkout.isError && <p role="alert">Order failed. Nothing was charged; you can retry safely.</p>}
        </aside>
      </main>
    </div>
  );
}
