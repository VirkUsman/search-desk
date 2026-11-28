import { describe, expect, it } from 'vitest';
import { suggest } from '../src/suggest.js';
import { useCatalogue } from './helpers.js';

const fx = useCatalogue('suggest');

describe('suggest', () => {
  it('completes a half typed word', async () => {
    const s = await suggest(fx.client, fx.alias, 'headph');
    expect(s.length).toBeGreaterThan(0);
    expect(s.every((x) => /headphones/i.test(x.title))).toBe(true);
  });

  it('matches a prefix of any word in the title', async () => {
    const s = await suggest(fx.client, fx.alias, 'wire');
    expect(s.length).toBeGreaterThan(0);
    expect(s.every((x) => /wire/i.test(x.title))).toBe(true);
  });

  it('wants every typed word to match', async () => {
    const s = await suggest(fx.client, fx.alias, 'wireless head');
    expect(s.length).toBeGreaterThan(0);
    for (const x of s) expect(x.title).toMatch(/wireless/i);
  });

  it('returns nothing for one character and nothing for a stranger', async () => {
    expect(await suggest(fx.client, fx.alias, 'h')).toEqual([]);
    expect(await suggest(fx.client, fx.alias, 'zzzz')).toEqual([]);
  });

  it('only suggests what is in stock and caps the list', async () => {
    const s = await suggest(fx.client, fx.alias, 'sne', 3);
    expect(s.length).toBeLessThanOrEqual(3);
    const bySku = new Map(fx.products.map((p) => [p.sku, p]));
    for (const x of s) expect(bySku.get(x.sku)?.in_stock).toBe(true);
  });
});
