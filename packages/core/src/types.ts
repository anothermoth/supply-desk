export interface Offer { id: number; vendor: string; unit_price_cents: number; in_stock: boolean }
export interface Product {
  id: number; sku: string; name: string; brand: string; category: string; description: string;
  best_price_cents: number | null; offers: Offer[];
}
export interface Page<T> { count: number; next: string | null; previous: string | null; results: T[] }
export interface OrderLine { offer_id: number; product: string; vendor: string; quantity: number; unit_price_cents: number }
export interface Order { id: number; created_at: string; total_cents: number; lines: OrderLine[] }
export interface ProductQuery { q: string; category: string }
