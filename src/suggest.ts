import type { Client } from '@elastic/elasticsearch';
import type { Product } from './types.js';

export interface Suggestion {
  sku: string;
  title: string;
  category: string;
}

/** Prefix matching on the edge n-gram subfield. One character is too broad to be useful. */
export async function suggest(client: Client, alias: string, q: string, size = 8): Promise<Suggestion[]> {
  const text = q.trim();
  if (text.length < 2) return [];
  const res = await client.search<Product>({
    index: alias,
    size: Math.min(Math.max(size, 1), 20),
    _source: ['sku', 'title', 'category'],
    query: {
      function_score: {
        query: {
          bool: {
            must: [{ match: { 'title.autocomplete': { query: text, operator: 'and' } } }],
            filter: [{ term: { in_stock: true } }],
          },
        },
        functions: [{ field_value_factor: { field: 'sold_30d', modifier: 'log2p', factor: 0.01, missing: 0 } }],
        boost_mode: 'multiply',
      },
    },
  });
  return res.hits.hits.map((h) => {
    const s = h._source as Product;
    return { sku: s.sku, title: s.title, category: s.category };
  });
}
