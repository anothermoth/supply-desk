import type { Offer, Product } from "./types";

export interface CartItem {
  offerId: number; productId: number; name: string; vendor: string; unitPriceCents: number; quantity: number;
}
export type Cart = Record<number, CartItem>;
export type CartAction =
  | { type: "add"; product: Product; offer: Offer; quantity?: number }
  | { type: "setQuantity"; offerId: number; quantity: number }
  | { type: "remove"; offerId: number }
  | { type: "clear" };

export const MAX_QTY = 999;

/** Pure reducer. No DOM or React imports, so a React Native app can reuse it unchanged. */
export function cartReducer(cart: Cart, action: CartAction): Cart {
  switch (action.type) {
    case "add": {
      if (!action.offer.in_stock) return cart;
      const prev = cart[action.offer.id];
      const quantity = Math.min(MAX_QTY, (prev?.quantity ?? 0) + (action.quantity ?? 1));
      return {
        ...cart,
        [action.offer.id]: {
          offerId: action.offer.id, productId: action.product.id, name: action.product.name,
          vendor: action.offer.vendor, unitPriceCents: action.offer.unit_price_cents, quantity,
        },
      };
    }
    case "setQuantity": {
      const item = cart[action.offerId];
      if (!item) return cart;
      if (action.quantity <= 0) return cartReducer(cart, { type: "remove", offerId: action.offerId });
      return { ...cart, [action.offerId]: { ...item, quantity: Math.min(MAX_QTY, Math.floor(action.quantity)) } };
    }
    case "remove": {
      const { [action.offerId]: _gone, ...rest } = cart;
      return rest;
    }
    case "clear":
      return {};
  }
}

export const cartItems = (cart: Cart): CartItem[] => Object.values(cart);
export const cartTotalCents = (cart: Cart): number => cartItems(cart).reduce((s, i) => s + i.unitPriceCents * i.quantity, 0);
export const cartCount = (cart: Cart): number => cartItems(cart).reduce((s, i) => s + i.quantity, 0);

/** Cheapest in-stock offer, ties broken by vendor name so the pick is stable. */
export function bestOffer(product: Product): Offer | undefined {
  return product.offers
    .filter((o) => o.in_stock)
    .sort((a, b) => a.unit_price_cents - b.unit_price_cents || a.vendor.localeCompare(b.vendor))[0];
}
