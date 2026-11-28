import type { Client } from '@elastic/elasticsearch';
import { afterAll, beforeAll } from 'vitest';
import { generateCatalogue } from '../src/catalogue.js';
import { makeClient } from '../src/client.js';
import { dropAll, seed } from '../src/indexer.js';
import type { Product } from '../src/types.js';

export interface Fixture {
  client: Client;
  alias: string;
  products: Product[];
}

/** One seeded alias per test file, removed afterwards. */
export function useCatalogue(name: string): Fixture {
  const fixture = {
    client: makeClient(),
    alias: `sdesk-test-${name}`,
    products: generateCatalogue(),
  } as Fixture;
  beforeAll(async () => {
    await dropAll(fixture.client, fixture.alias);
    await seed(fixture.client, fixture.alias, fixture.products);
  });
  afterAll(async () => {
    await dropAll(fixture.client, fixture.alias);
    await fixture.client.close();
  });
  return fixture;
}
