import type { Client, estypes } from '@elastic/elasticsearch';
import type { Product } from './types.js';

export type SortKey = 'relevance' | 'price_asc' | 'price_desc' | 'rating';

export interface Filters {
  category?: string[];
  brand?: string[];
  color?: string[];
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
}

export interface SearchParams extends Filters {
  q?: string;
  sort?: SortKey;
  size?: number;
  /** Opaque cursor from a previous response. */
  after?: string;
  /** Turns the stock and popularity boosts off. Used to measure what they are worth. */
  boost?: boolean;
}

export interface Bucket {
  value: string;
  count: number;
}

export interface SearchResult {
  total: number;
  hits: Array<{ product: Product; score: number | null }>;
  facets: {
    category: Bucket[];
    brand: Bucket[];
    color: Bucket[];
    price: Array<{ label: string; from?: number; to?: number; count: number }>;
  };
  next: string | null;
}

export const PRICE_BANDS = [
  { key: 'under-25', to: 25 },
  { key: '25-50', from: 25, to: 50 },
  { key: '50-100', from: 50, to: 100 },
  { key: '100-250', from: 100, to: 250 },
  { key: '250-plus', from: 250 },
];

const TEXT_FIELDS = ['title^4', 'brand^2', 'tags^2', 'description'];

export function textQuery(q: string): estypes.QueryDslQueryContainer {
  return {
    bool: {
      should: [
        // Up to two words must all appear somewhere across the fields. From
        // three words one may be missing: "insulated water bottle" is a query
        // for a bottle, and no title carries all three words.
        { multi_match: { query: q, type: 'cross_fields', minimum_should_match: '2<-1', fields: TEXT_FIELDS } },
        // The same words in the title, in order, are worth more.
        { match_phrase: { title: { query: q, boost: 2 } } },
        // A typo still finds something, but ranks under a clean match.
        { multi_match: { query: q, type: 'best_fields', operator: 'and', fields: ['title', 'brand'], fuzziness: 'AUTO', prefix_length: 1, boost: 0.3 } },
      ],
      minimum_should_match: 1,
    },
  };
}

function filterClauses(f: Filters, skip?: keyof Filters | 'price'): estypes.QueryDslQueryContainer[] {
  const out: estypes.QueryDslQueryContainer[] = [];
  if (f.category?.length && skip !== 'category') out.push({ terms: { category: f.category } });
  if (f.brand?.length && skip !== 'brand') out.push({ terms: { 'brand.keyword': f.brand } });
  if (f.color?.length && skip !== 'color') out.push({ terms: { color: f.color } });
  if ((f.minPrice !== undefined || f.maxPrice !== undefined) && skip !== 'price') {
    const range: { gte?: number; lte?: number } = {};
    if (f.minPrice !== undefined) range.gte = f.minPrice;
    if (f.maxPrice !== undefined) range.lte = f.maxPrice;
    out.push({ range: { price: range } });
  }
  if (f.inStock) out.push({ term: { in_stock: true } });
  return out;
}

function allOf(clauses: estypes.QueryDslQueryContainer[]): estypes.QueryDslQueryContainer {
  return clauses.length ? { bool: { filter: clauses } } : { match_all: {} };
}

export function scoredQuery(p: SearchParams): estypes.QueryDslQueryContainer {
  const q = p.q?.trim();
  const base: estypes.QueryDslQueryContainer = q ? textQuery(q) : { match_all: {} };
  if (p.boost === false) return base;
  return {
    function_score: {
      query: base,
      score_mode: 'multiply',
      boost_mode: 'multiply',
      functions: [
        { filter: { term: { in_stock: true } }, weight: 1.5 },
        { field_value_factor: { field: 'sold_30d', modifier: 'log2p', factor: 0.01, missing: 0 } },
      ],
    },
  };
}

// search_after needs a total order. Every sort ends on sku, which is unique, so
// two products with the same score, price or rating still have a fixed place.
// A bare `_score` sort is not enough: Elasticsearch returns no sort values for
// it, so there is nothing to build a cursor from.
function sortFor(sort: SortKey): estypes.Sort {
  const tiebreak = { sku: 'asc' } as const;
  switch (sort) {
    case 'price_asc':
      return [{ price: 'asc' }, tiebreak];
    case 'price_desc':
      return [{ price: 'desc' }, tiebreak];
    case 'rating':
      return [{ rating: 'desc' }, tiebreak];
    default:
      return [{ _score: { order: 'desc' } }, tiebreak];
  }
}

export function encodeCursor(sortValues: estypes.SortResults): string {
  return Buffer.from(JSON.stringify(sortValues)).toString('base64url');
}

export function decodeCursor(cursor: string): estypes.SortResults {
  try {
    const v: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    if (!Array.isArray(v)) throw new Error('not an array');
    return v as estypes.SortResults;
  } catch {
    throw new Error('invalid cursor');
  }
}

export function buildSearch(p: SearchParams): estypes.SearchRequest {
  const size = Math.min(Math.max(p.size ?? 20, 1), 100);
  const facetBase = (skip: keyof Filters | 'price') => ({
    filter: allOf(filterClauses(p, skip)),
  });
  const body: estypes.SearchRequest = {
    size,
    track_total_hits: true,
    query: scoredQuery(p),
    // Hits honour every filter. Facet counts are computed below with their own
    // filter left out, so ticking "blue" does not make the other colours vanish.
    post_filter: allOf(filterClauses(p)),
    sort: sortFor(p.sort ?? 'relevance'),
    aggs: {
      category: { ...facetBase('category'), aggs: { v: { terms: { field: 'category', size: 20 } } } },
      brand: { ...facetBase('brand'), aggs: { v: { terms: { field: 'brand.keyword', size: 20 } } } },
      color: { ...facetBase('color'), aggs: { v: { terms: { field: 'color', size: 20 } } } },
      price: {
        ...facetBase('price'),
        aggs: { v: { range: { field: 'price', ranges: PRICE_BANDS.map((b) => ({ key: b.key, ...('from' in b ? { from: b.from } : {}), ...('to' in b ? { to: b.to } : {}) })) } } },
      },
    },
  };
  if (p.after) body.search_after = decodeCursor(p.after);
  return body;
}

type TermsAgg = { v: { buckets: Array<{ key: string; doc_count: number }> } };
type RangeAgg = { v: { buckets: Array<{ key: string; from?: number; to?: number; doc_count: number }> } };

export async function search(client: Client, alias: string, p: SearchParams): Promise<SearchResult> {
  const size = Math.min(Math.max(p.size ?? 20, 1), 100);
  const res = await client.search<Product>({ index: alias, ...buildSearch(p) });
  const aggs = res.aggregations as unknown as { category: TermsAgg; brand: TermsAgg; color: TermsAgg; price: RangeAgg };
  const terms = (a: TermsAgg): Bucket[] => a.v.buckets.map((b) => ({ value: b.key, count: b.doc_count }));
  const hits = res.hits.hits;
  const last = hits[hits.length - 1];
  const total = typeof res.hits.total === 'number' ? res.hits.total : (res.hits.total?.value ?? 0);
  return {
    total,
    hits: hits.map((h) => ({ product: h._source as Product, score: h._score ?? null })),
    facets: {
      category: terms(aggs.category),
      brand: terms(aggs.brand),
      color: terms(aggs.color),
      price: aggs.price.v.buckets.map((b) => ({ label: b.key, ...(b.from !== undefined ? { from: b.from } : {}), ...(b.to !== undefined ? { to: b.to } : {}), count: b.doc_count })),
    },
    next: hits.length === size && last?.sort ? encodeCursor(last.sort) : null,
  };
}
