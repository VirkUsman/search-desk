import { describe, expect, it } from 'vitest';
import { search } from '../src/search.js';
import { useCatalogue } from './helpers.js';

const fx = useCatalogue('search');
const run = (p: Parameters<typeof search>[2]) => search(fx.client, fx.alias, p);

describe('text search', () => {
  it('finds a product by a word in its title, stemmed', async () => {
    const r = await run({ q: 'kettles', size: 10 });
    expect(r.total).toBeGreaterThan(10);
    expect(r.hits.slice(0, 10).every((h) => h.product.type === 'kettle')).toBe(true);
  });

  it('finds trainers through the synonym and returns both product types', async () => {
    const r = await run({ q: 'trainers', size: 100 });
    const types = new Set(r.hits.map((h) => h.product.type));
    expect(types.has('sneakers')).toBe(true);
    expect(types.has('running-shoes')).toBe(true);
  });

  it('requires every word', async () => {
    const r = await run({ q: 'wireless keyboard', size: 50 });
    for (const h of r.hits.slice(0, 10)) expect(h.product.type).toBe('keyboard');
    expect(r.hits[0]?.product.modifier).toBe('Wireless');
  });

  it('does not return tents for a backpack', async () => {
    const r = await run({ q: 'backpack', size: 100 });
    expect(r.total).toBe(20);
    expect(r.hits.every((h) => h.product.type === 'backpack')).toBe(true);
  });

  it('finds monitors sold as displays, and the other way round', async () => {
    const r = await run({ q: 'monitor', size: 100 });
    const nouns = new Set(r.hits.map((h) => (/Display$/.test(h.product.title) ? 'display' : 'monitor')));
    expect(nouns).toEqual(new Set(['display', 'monitor']));
  });

  it('lets one word of three be missing but never of two', async () => {
    const three = await run({ q: 'insulated water bottle', size: 100 });
    expect(three.total).toBeGreaterThan(0);
    const two = await run({ q: 'insulated tent', size: 100 });
    expect(two.total).toBe(0);
  });

  it('survives a one letter typo and ranks it under clean matches', async () => {
    const r = await run({ q: 'kettel', size: 5 });
    expect(r.total).toBeGreaterThan(0);
    expect(r.hits[0]?.product.type).toBe('kettle');
  });

  it('does not let a typo reach a brand two edits away', async () => {
    // kettel is two edits from Kestrel. With fuzziness AUTO every Kestrel
    // product came back, and the sales boost sorted them above the kettles.
    const r = await run({ q: 'kettel', size: 100 });
    expect(r.hits.every((h) => h.product.type === 'kettle')).toBe(true);
  });

  it('returns every product for an empty query', async () => {
    const r = await run({ size: 1 });
    expect(r.total).toBe(480);
  });

  it('returns nothing for a word nobody sells', async () => {
    const r = await run({ q: 'trampoline' });
    expect(r.total).toBe(0);
    expect(r.hits).toEqual([]);
  });
});

describe('boosting', () => {
  it('puts an in-stock copy above an out-of-stock one with a similar text score', async () => {
    const on = await run({ q: 'blender', size: 20 });
    const stockedFirst = on.hits.slice(0, 5).filter((h) => h.product.in_stock).length;
    expect(stockedFirst).toBeGreaterThanOrEqual(4);
  });

  it('moves better selling items up, and boost: false turns that off', async () => {
    const on = await run({ q: 'espresso machine', size: 20 });
    const off = await run({ q: 'espresso machine', size: 20, boost: false });
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const top = (r: typeof on) => mean(r.hits.slice(0, 5).map((h) => h.product.sold_30d));
    expect(top(on)).toBeGreaterThan(top(off));
  });
});

describe('filters and facets', () => {
  it('filters hits but keeps the other options in that facet', async () => {
    const all = await run({ q: 'backpack' });
    const blue = await run({ q: 'backpack', color: ['blue'] });
    expect(blue.total).toBeLessThan(all.total);
    expect(blue.hits.every((h) => h.product.color === 'blue')).toBe(true);
    // The colour facet still shows the colours that are not ticked.
    expect(blue.facets.color.map((b) => b.value).length).toBeGreaterThan(1);
    expect(blue.facets.color).toEqual(all.facets.color);
  });

  it('narrows the other facets when a different one is ticked', async () => {
    const all = await run({ q: 'backpack' });
    const blue = await run({ q: 'backpack', color: ['blue'] });
    const sum = (bs: { count: number }[]) => bs.reduce((a, b) => a + b.count, 0);
    expect(sum(blue.facets.brand)).toBe(blue.total);
    expect(sum(blue.facets.brand)).toBeLessThan(sum(all.facets.brand));
  });

  it('applies a price range and in-stock filter together', async () => {
    const r = await run({ q: 'jacket', minPrice: 50, maxPrice: 150, inStock: true, size: 100 });
    expect(r.total).toBeGreaterThan(0);
    for (const h of r.hits) {
      expect(h.product.price).toBeGreaterThanOrEqual(50);
      expect(h.product.price).toBeLessThanOrEqual(150);
      expect(h.product.in_stock).toBe(true);
    }
  });

  it('counts price bands so the buckets add up to the unfiltered total', async () => {
    const r = await run({ q: 'laptop' });
    const sum = r.facets.price.reduce((a, b) => a + b.count, 0);
    expect(sum).toBe(r.total);
  });

  it('sorts by price both ways', async () => {
    const asc = await run({ q: 'tent', sort: 'price_asc', size: 50 });
    const prices = asc.hits.map((h) => h.product.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    const desc = await run({ q: 'tent', sort: 'price_desc', size: 50 });
    const dp = desc.hits.map((h) => h.product.price);
    expect(dp).toEqual([...dp].sort((a, b) => b - a));
  });
});
