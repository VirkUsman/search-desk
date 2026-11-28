import { describe, expect, it } from 'vitest';
import { buildSearch, decodeCursor, encodeCursor } from '../src/search.js';

describe('buildSearch', () => {
  it('puts filters in post_filter, not in the scored query', () => {
    const body = buildSearch({ q: 'kettle', color: ['blue'], maxPrice: 50 });
    expect(JSON.stringify(body.query)).not.toContain('"color"');
    expect(JSON.stringify(body.post_filter)).toContain('"color"');
    expect(JSON.stringify(body.post_filter)).toContain('"lte":50');
  });

  it('leaves a facet\'s own filter out of that facet', () => {
    const body = buildSearch({ color: ['blue'], brand: ['Aurora'] });
    const colorFacet = JSON.stringify((body.aggs as Record<string, unknown>).color);
    const brandFacet = JSON.stringify((body.aggs as Record<string, unknown>).brand);
    expect(colorFacet).toContain('brand.keyword');
    expect(colorFacet).not.toContain('"terms":{"color"');
    expect(brandFacet).toContain('"color":["blue"]');
  });

  it('uses match_all with no text and no boost wrapper when boost is off', () => {
    expect(buildSearch({ boost: false }).query).toEqual({ match_all: {} });
  });

  it('ends every sort on sku so a cursor has a total order', () => {
    for (const sort of ['relevance', 'price_asc', 'price_desc', 'rating'] as const) {
      const order = buildSearch({ sort }).sort as Array<Record<string, unknown>>;
      expect(order[order.length - 1]).toEqual({ sku: 'asc' });
    }
  });

  it('clamps size between 1 and 100', () => {
    expect(buildSearch({ size: 5000 }).size).toBe(100);
    expect(buildSearch({ size: 0 }).size).toBe(1);
    expect(buildSearch({}).size).toBe(20);
  });

  it('round-trips a cursor and rejects junk', () => {
    const c = encodeCursor([1.5, 'SD-0001']);
    expect(decodeCursor(c)).toEqual([1.5, 'SD-0001']);
    expect(() => decodeCursor('not a cursor')).toThrow('invalid cursor');
    expect(() => decodeCursor(Buffer.from('{"a":1}').toString('base64url'))).toThrow('invalid cursor');
  });
});
