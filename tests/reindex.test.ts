import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { currentIndices } from '../src/indexer.js';
import { reindex } from '../src/reindex.js';
import { search } from '../src/search.js';
import { useCatalogue } from './helpers.js';

const fx = useCatalogue('reindex');

describe('reindex through an alias swap', () => {
  it('moves the alias to a new index, copies every document and drops the old one', async () => {
    const before = await currentIndices(fx.client, fx.alias);
    const res = await reindex(fx.client, fx.alias);
    expect(res.docs).toBe(480);
    expect(res.from).toEqual(before);
    expect(res.to).not.toBe(before[0]);
    expect(await currentIndices(fx.client, fx.alias)).toEqual([res.to]);
    expect(await fx.client.indices.exists({ index: before[0] as string })).toBe(false);
    const r = await search(fx.client, fx.alias, { size: 1 });
    expect(r.total).toBe(480);
  });

  it('answers every search while it runs', async () => {
    let stop = false;
    const seen = new Set<number>();
    let failures = 0;
    let calls = 0;
    const hammer = (async () => {
      while (!stop) {
        try {
          const r = await search(fx.client, fx.alias, { size: 1 });
          seen.add(r.total);
        } catch {
          failures++;
        }
        calls++;
      }
    })();
    await reindex(fx.client, fx.alias);
    await reindex(fx.client, fx.alias);
    stop = true;
    await hammer;
    expect(calls).toBeGreaterThan(10);
    expect(failures).toBe(0);
    expect([...seen]).toEqual([480]);
  });

  it('applies new analysis settings to the new index only after the swap', async () => {
    const withSynonyms = await search(fx.client, fx.alias, { q: 'rucksack', size: 100 });
    expect(withSynonyms.total).toBe(20);
    await reindex(fx.client, fx.alias, { synonyms: [] });
    const without = await search(fx.client, fx.alias, { q: 'rucksack', size: 100 });
    expect(without.total).toBeGreaterThan(0);
    expect(without.total).toBeLessThan(20);
    await reindex(fx.client, fx.alias);
    expect((await search(fx.client, fx.alias, { q: 'rucksack', size: 100 })).total).toBe(20);
  });

  it('leaves the live index and the alias alone when the new index cannot be built', async () => {
    const before = await currentIndices(fx.client, fx.alias);
    await expect(reindex(fx.client, fx.alias, { shards: 0 })).rejects.toThrow();
    expect(await currentIndices(fx.client, fx.alias)).toEqual(before);
    const all = await fx.client.cat.indices({ index: `${fx.alias}-*`, format: 'json' });
    expect(all).toHaveLength(1);
    expect((await search(fx.client, fx.alias, { size: 1 })).total).toBe(480);
  });

  it('refuses an alias that points at nothing', async () => {
    await expect(reindex(fx.client, 'sdesk-test-reindex-missing')).rejects.toThrow(/seed it first/);
  });

  it('is reachable over HTTP, and wants the token when one is set', async () => {
    const app = buildApp({ client: fx.client, alias: fx.alias, adminToken: 's3cret' });
    expect((await app.inject({ method: 'POST', url: '/admin/reindex' })).statusCode).toBe(401);
    const ok = await app.inject({ method: 'POST', url: '/admin/reindex', headers: { authorization: 'Bearer s3cret' } });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().docs).toBe(480);
    const bad = await app.inject({ method: 'POST', url: '/admin/reindex', headers: { authorization: 'Bearer s3cret' }, payload: { nope: 1 } });
    expect(bad.statusCode).toBe(400);
    await app.close();
  });
});
