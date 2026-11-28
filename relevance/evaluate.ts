import type { Client } from '@elastic/elasticsearch';
import { search, type SearchParams, type SearchResult } from '../src/search.js';
import type { Product } from '../src/types.js';
import { JUDGMENTS, gradeOf } from './judgments.js';
import { mean, ndcgAtK, precisionAtK } from './metrics.js';

export interface QueryScore {
  q: string;
  precisionAt5: number;
  ndcgAt10: number;
  top: string[];
}

export interface Report {
  queries: QueryScore[];
  precisionAt5: number;
  ndcgAt10: number;
}

export type Searcher = (p: SearchParams) => Promise<SearchResult>;

export function liveSearcher(client: Client, alias: string): Searcher {
  return (p) => search(client, alias, p);
}

export async function evaluate(searcher: Searcher, products: Product[]): Promise<Report> {
  const queries: QueryScore[] = [];
  for (const j of JUDGMENTS) {
    const res = await searcher({ q: j.q, size: 10 });
    const grades = res.hits.map((h) => gradeOf(j, h.product));
    const all = products.map((p) => gradeOf(j, p));
    queries.push({
      q: j.q,
      precisionAt5: precisionAtK(grades, 5),
      ndcgAt10: ndcgAtK(grades, all, 10),
      top: res.hits.slice(0, 5).map((h) => h.product.title),
    });
  }
  return {
    queries,
    precisionAt5: mean(queries.map((q) => q.precisionAt5)),
    ndcgAt10: mean(queries.map((q) => q.ndcgAt10)),
  };
}
