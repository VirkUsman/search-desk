import { describe, expect, it } from 'vitest';
import { CATALOGUE_TYPES, generateCatalogue } from '../src/catalogue.js';

describe('catalogue', () => {
  const products = generateCatalogue();

  it('has 480 products across 24 types', () => {
    expect(products).toHaveLength(480);
    expect(CATALOGUE_TYPES).toHaveLength(24);
  });

  it('is identical on every call with the same seed', () => {
    expect(generateCatalogue()).toEqual(products);
    expect(generateCatalogue(7)).not.toEqual(products);
  });

  it('has unique skus and unique titles within a type', () => {
    expect(new Set(products.map((p) => p.sku)).size).toBe(products.length);
    const keys = products.map((p) => `${p.type}|${p.title}`);
    expect(new Set(keys).size).toBe(products.length);
  });

  it('has a mix of stock states and a skewed sales curve', () => {
    const out = products.filter((p) => !p.in_stock).length;
    expect(out).toBeGreaterThan(40);
    expect(out).toBeLessThan(200);
    const sorted = products.map((p) => p.sold_30d).sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)] as number;
    const top = sorted[sorted.length - 1] as number;
    expect(top).toBeGreaterThan(median * 10);
  });

  it('keeps prices and ratings in range', () => {
    for (const p of products) {
      expect(p.price).toBeGreaterThan(0);
      expect(p.rating).toBeGreaterThanOrEqual(3);
      expect(p.rating).toBeLessThanOrEqual(5);
    }
  });
});
