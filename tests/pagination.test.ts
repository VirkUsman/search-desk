import { describe, expect, it } from 'vitest';
import { search, type SearchParams } from '../src/search.js';
import { useCatalogue } from './helpers.js';

const fx = useCatalogue('pagination');

async function walk(p: SearchParams): Promise<string[]> {
  const skus: string[] = [];
  let after: string | undefined;
  for (let i = 0; i < 100; i++) {
    const r = await search(fx.client, fx.alias, { ...p, ...(after ? { after } : {}) });
    skus.push(...r.hits.map((h) => h.product.sku));
    if (!r.next) return skus;
    after = r.next;
  }
  throw new Error('cursor never ended');
}

describe('pagination', () => {
  it('gives a cursor on a full page and a different second page', async () => {
    const first = await search(fx.client, fx.alias, { q: 'tent', size: 5 });
    expect(first.next).not.toBeNull();
    const second = await search(fx.client, fx.alias, { q: 'tent', size: 5, after: first.next as string });
    expect(second.hits).toHaveLength(5);
    expect(second.hits[0]?.product.sku).not.toBe(first.hits[0]?.product.sku);
  });

  it('has no cursor when the result fits on one page', async () => {
    const r = await search(fx.client, fx.alias, { q: 'trampoline', size: 5 });
    expect(r.next).toBeNull();
  });

  it('walks a text search to the end without a repeat or a gap', async () => {
    const total = (await search(fx.client, fx.alias, { q: 'tent', size: 1 })).total;
    const skus = await walk({ q: 'tent', size: 4 });
    expect(skus).toHaveLength(total);
    expect(new Set(skus).size).toBe(total);
  });

  it('walks the whole catalogue in one order whatever the page size', async () => {
    const a = await walk({ size: 37 });
    const b = await walk({ size: 100 });
    expect(a).toHaveLength(480);
    expect(new Set(a).size).toBe(480);
    expect(a).toEqual(b);
  });

  it.each(['price_asc', 'price_desc', 'rating'] as const)('walks %s without a repeat or a gap', async (sort) => {
    const skus = await walk({ sort, size: 41 });
    expect(skus).toHaveLength(480);
    expect(new Set(skus).size).toBe(480);
  });
});
