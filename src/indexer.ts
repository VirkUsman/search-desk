import type { Client } from '@elastic/elasticsearch';
import { indexBody, type IndexOptions } from './mapping.js';
import type { Product } from './types.js';

/** Index names look like `products-000003`; the alias is the stable name. */
export async function currentIndices(client: Client, alias: string): Promise<string[]> {
  const exists = await client.indices.existsAlias({ name: alias });
  if (!exists) return [];
  const res = await client.indices.getAlias({ name: alias });
  return Object.keys(res);
}

export function nextIndexName(alias: string, current: string[]): string {
  const nums = current
    .map((n) => Number(n.slice(alias.length + 1)))
    .filter((n) => Number.isInteger(n));
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `${alias}-${String(next).padStart(6, '0')}`;
}

export async function createIndex(client: Client, name: string, opts?: IndexOptions): Promise<void> {
  await client.indices.create({ index: name, ...indexBody(opts) });
}

export async function bulkIndex(client: Client, index: string, products: Product[]): Promise<void> {
  if (products.length === 0) return;
  const operations = products.flatMap((p) => [{ index: { _index: index, _id: p.sku } }, p]);
  const res = await client.bulk({ operations, refresh: true });
  if (res.errors) {
    const first = res.items.find((i) => i.index?.error)?.index?.error;
    throw new Error(`bulk indexing failed: ${JSON.stringify(first)}`);
  }
}

/** First load: a fresh versioned index with the alias pointing at it. */
export async function seed(client: Client, alias: string, products: Product[], opts?: IndexOptions): Promise<string> {
  const name = nextIndexName(alias, await currentIndices(client, alias));
  await createIndex(client, name, opts);
  await bulkIndex(client, name, products);
  await client.indices.putAlias({ index: name, name: alias });
  return name;
}

export async function dropAll(client: Client, alias: string): Promise<void> {
  const names = await currentIndices(client, alias);
  if (names.length) await client.indices.delete({ index: names, ignore_unavailable: true });
}
