import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { useCatalogue } from './helpers.js';

const fx = useCatalogue('server');
let app: FastifyInstance;

beforeAll(async () => {
  app = buildApp({ client: fx.client, alias: fx.alias });
  await app.ready();
});
afterAll(async () => {
  await app.close();
});

describe('http api', () => {
  it('reports the alias and its index on /health', async () => {
    const res = await app.inject('/health');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ ok: true, alias: fx.alias, indices: [`${fx.alias}-000001`] });
  });

  it('searches with repeated query parameters as lists', async () => {
    const res = await app.inject('/search?q=backpack&color=black&color=navy&size=50');
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.total).toBeGreaterThan(0);
    for (const h of body.hits) expect(['black', 'navy']).toContain(h.product.color);
  });

  it('coerces numbers and booleans', async () => {
    const res = await app.inject('/search?q=lamp&maxPrice=40&inStock=true&size=100');
    expect(res.statusCode).toBe(200);
    for (const h of res.json().hits) {
      expect(h.product.price).toBeLessThanOrEqual(40);
      expect(h.product.in_stock).toBe(true);
    }
  });

  it('rejects an unknown parameter, a bad sort and an oversized page', async () => {
    expect((await app.inject('/search?nope=1')).statusCode).toBe(400);
    expect((await app.inject('/search?sort=cheapest')).statusCode).toBe(400);
    expect((await app.inject('/search?size=500')).statusCode).toBe(400);
  });

  it('answers 400 for a cursor it cannot read', async () => {
    const res = await app.inject('/search?q=tent&after=garbage');
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: 'invalid cursor' });
  });

  it('serves suggestions', async () => {
    const res = await app.inject('/suggest?q=kett');
    expect(res.statusCode).toBe(200);
    expect(res.json().suggestions.length).toBeGreaterThan(0);
  });
});
