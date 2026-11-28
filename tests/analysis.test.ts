import { describe, expect, it } from 'vitest';
import { useCatalogue } from './helpers.js';

const fx = useCatalogue('analysis');

async function tokens(field: string, text: string, analyzer?: string): Promise<string[]> {
  const res = await fx.client.indices.analyze({
    index: fx.alias,
    ...(analyzer ? { analyzer } : { field }),
    text,
  });
  return res.tokens?.map((t) => t.token) ?? [];
}

describe('analyzers', () => {
  it('stems at index time so running and runs meet', async () => {
    expect(await tokens('title', 'Running Shoes')).toEqual(['run', 'shoe']);
    expect(await tokens('title', 'runs', 'product_text')).toEqual(['run']);
  });

  it('keeps backpacking apart from backpack', async () => {
    expect(await tokens('title', 'Backpacking Tent', 'product_text')).toEqual(['backpacking', 'tent']);
    expect(await tokens('title', 'Backpack', 'product_text')).toEqual(['backpack']);
  });

  it('folds accents and drops possessives and stop words', async () => {
    expect(await tokens('title', "The Café's Kettle", 'product_text')).toEqual(['cafe', 'kettl']);
  });

  it('expands synonyms at search time only', async () => {
    const search = await tokens('title', 'trainers', 'product_text_search');
    expect(search).toContain('sneaker');
    expect(search).toContain('trainer');
    // The index side keeps what the title says and nothing more.
    expect(await tokens('title', 'trainers', 'product_text')).toEqual(['trainer']);
  });

  it('handles a two word synonym as a graph', async () => {
    const search = await tokens('title', 'raincoat', 'product_text_search');
    expect(search).toEqual(expect.arrayContaining(['rain', 'jacket', 'raincoat']));
  });

  it('builds edge n-grams for autocomplete and does not gram the query', async () => {
    expect(await tokens('title.autocomplete', 'Head', 'autocomplete_index')).toEqual(['he', 'hea', 'head']);
    expect(await tokens('title.autocomplete', 'Head', 'autocomplete_search')).toEqual(['head']);
  });

  it('refuses a document with a field the mapping does not know', async () => {
    await expect(
      fx.client.index({ index: fx.alias, document: { sku: 'X', surprise: 1 } }),
    ).rejects.toThrow(/strict_dynamic_mapping|dynamic/i);
  });
});
