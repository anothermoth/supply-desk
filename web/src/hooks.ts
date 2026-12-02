import { cartReducer, queryKeys, type Cart, type ProductQuery } from "@sd/core";
import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useReducer, useRef, useState } from "react";
import { useApi } from "./ApiContext";

export function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

/** Pages stream in as the list nears its end. Each query key is its own cache entry, so going back to a prior search is instant. */
export function useProducts(query: ProductQuery) {
  const api = useApi();
  return useInfiniteQuery({
    queryKey: queryKeys.products(query),
    queryFn: ({ pageParam, signal }) => api.products(query, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last, _all, lastParam) => (last.next ? lastParam + 1 : undefined),
  });
}

export const useCategories = () => {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.categories, queryFn: () => api.categories(), staleTime: 10 * 60_000 });
};

const STORAGE_KEY = "sd.cart.v1";
function loadCart(): Cart {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Cart; } catch { return {}; }
}
export function useCart() {
  const [cart, dispatch] = useReducer(cartReducer, undefined, loadCart);
  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); }, [cart]);
  return [cart, dispatch] as const;
}

/** One idempotency key per checkout attempt. A retry after a timeout reuses it, so the server never double-orders. */
export function useCheckout(onSuccess: () => void) {
  const api = useApi();
  const key = useRef<string | null>(null);
  return useMutation({
    mutationFn: async (items: Parameters<typeof api.placeOrder>[0]) => {
      key.current ??= crypto.randomUUID();
      return api.placeOrder(items, key.current);
    },
    onSuccess: () => { key.current = null; onSuccess(); },
  });
}
