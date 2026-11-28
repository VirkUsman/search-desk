export interface Product {
  sku: string;
  title: string;
  brand: string;
  /** Internal product type. Stored for judging and facets, never searched. */
  type: string;
  category: string;
  modifier: string;
  color: string;
  price: number;
  rating: number;
  rating_count: number;
  /** Units sold in the last 30 days. */
  sold_30d: number;
  in_stock: boolean;
  description: string;
  tags: string[];
}
