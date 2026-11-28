import { beforeAll, describe, expect, it } from 'vitest';
import { loadBaseline, regressions } from '../relevance/compare.js';
import { evaluate, liveSearcher, type Report, type Searcher } from '../relevance/evaluate.js';
import { JUDGMENTS } from '../relevance/judgments.js';
import type { Product } from '../src/types.js';
import { useCatalogue } from './helpers.js';

const fx = useCatalogue('relevance');
const baseline = loadBaseline();
let report: Report;

beforeAll(async () => {
  report = await evaluate(liveSearcher(fx.client, fx.alias), fx.products);
  console.log(`precision@5 ${report.precisionAt5.toFixed(4)}  nDCG@10 ${report.ndcgAt10.toFixed(4)}  queries ${report.queries.length}`);
});

describe('relevance against the recorded baseline', () => {
  it('has a baseline for every judged query', () => {
    expect(Object.keys(baseline.queries).sort()).toEqual(JUDGMENTS.map((j) => j.q).sort());
  });

  it('keeps precision@5 at or above the baseline', () => {
    expect(report.precisionAt5).toBeGreaterThanOrEqual(baseline.precisionAt5 - 0.001);
  });

  it('keeps nDCG@10 at or above the baseline', () => {
    expect(report.ndcgAt10).toBeGreaterThanOrEqual(baseline.ndcgAt10 - 0.001);
  });

  it('has no single query that fell more than 0.1 below its own baseline', () => {
    expect(regressions(report, baseline)).toEqual([]);
  });

  it('never returns an empty page for a judged query', () => {
    for (const q of report.queries) expect(q.top.length, q.q).toBeGreaterThan(0);
  });
});

describe('the check can fail', () => {
  // A plain title match with the standard analyzer: no stemming, no synonyms,
  // no boosts, no typo tolerance. If this scored as well as the real thing the
  // judged set would be measuring nothing.
  const plain: Searcher = async (p) => {
    const res = await fx.client.search<Product>({
      index: fx.alias,
      size: p.size ?? 10,
      query: p.q ? { match: { 'title.autocomplete': { query: p.q, operator: 'or' } } } : { match_all: {} },
    });
    return {
      total: 0,
      hits: res.hits.hits.map((h) => ({ product: h._source as Product, score: h._score ?? null })),
      facets: { category: [], brand: [], color: [], price: [] },
      next: null,
    };
  };

  it('reports a regression for a worse ranking', async () => {
    const worse = await evaluate(plain, fx.products);
    expect(worse.ndcgAt10).toBeLessThan(baseline.ndcgAt10 - 0.1);
    const lines = regressions(worse, baseline);
    expect(lines.length).toBeGreaterThan(5);
    expect(lines.join('\n')).toMatch(/nDCG@10/);
  });

  it('shows what the boosts cost and buy', async () => {
    // The judged grades reward stock but not popularity, so the sales boost can
    // only cost nDCG here. It is kept for the product, and the cost is bounded.
    const run = (boost: boolean) =>
      evaluate((p) => liveSearcher(fx.client, fx.alias)({ ...p, boost }), fx.products);
    const off = await run(false);
    const inStockShare = async (boost: boolean) => {
      let seen = 0;
      let inStock = 0;
      for (const j of JUDGMENTS) {
        const r = await liveSearcher(fx.client, fx.alias)({ q: j.q, size: 5, boost });
        for (const h of r.hits) {
          seen++;
          if (h.product.in_stock) inStock++;
        }
      }
      return inStock / seen;
    };
    expect(await inStockShare(true)).toBeGreaterThan(await inStockShare(false));
    expect(report.ndcgAt10).toBeGreaterThan(off.ndcgAt10 - 0.02);
  });
});
