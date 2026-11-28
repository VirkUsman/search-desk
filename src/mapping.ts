import type { estypes } from '@elastic/elasticsearch';
import { SYNONYMS } from './synonyms.js';

export interface IndexOptions {
  synonyms?: string[];
  shards?: number;
}

export function indexBody(opts: IndexOptions = {}): {
  settings: estypes.IndicesIndexSettings;
  mappings: estypes.MappingTypeMapping;
} {
  const synonyms = opts.synonyms ?? SYNONYMS;
  return {
    settings: {
      number_of_shards: opts.shards ?? 1,
      number_of_replicas: 0,
      analysis: {
        filter: {
          // The English stemmer turns backpacking into backpack, so a backpack
          // query returned tents. Words listed here skip the stemmer.
          keep_whole: { type: 'keyword_marker', keywords: ['backpacking'] },
          english_stemmer: { type: 'stemmer', language: 'english' },
          english_possessive: { type: 'stemmer', language: 'possessive_english' },
          english_stop: { type: 'stop', stopwords: '_english_' },
          catalogue_synonyms: {
            type: 'synonym_graph',
            synonyms,
            lenient: true,
          },
          edge_2_15: { type: 'edge_ngram', min_gram: 2, max_gram: 15 },
        },
        analyzer: {
          // Index time: fold case and accents, stem. No synonyms here.
          product_text: {
            type: 'custom',
            tokenizer: 'standard',
            filter: ['lowercase', 'asciifolding', 'english_possessive', 'english_stop', 'keep_whole', 'english_stemmer'],
          },
          // Query time: expand synonyms on the unstemmed words, then stem the result.
          product_text_search: {
            type: 'custom',
            tokenizer: 'standard',
            filter: ['lowercase', 'asciifolding', 'english_possessive', 'english_stop', 'catalogue_synonyms', 'keep_whole', 'english_stemmer'],
          },
          autocomplete_index: {
            type: 'custom',
            tokenizer: 'standard',
            filter: ['lowercase', 'asciifolding', 'edge_2_15'],
          },
          autocomplete_search: {
            type: 'custom',
            tokenizer: 'standard',
            filter: ['lowercase', 'asciifolding'],
          },
        },
      },
    },
    mappings: {
      dynamic: 'strict',
      properties: {
        sku: { type: 'keyword' },
        title: {
          type: 'text',
          analyzer: 'product_text',
          search_analyzer: 'product_text_search',
          fields: {
            autocomplete: {
              type: 'text',
              analyzer: 'autocomplete_index',
              search_analyzer: 'autocomplete_search',
            },
          },
        },
        description: { type: 'text', analyzer: 'product_text', search_analyzer: 'product_text_search' },
        tags: { type: 'text', analyzer: 'product_text', search_analyzer: 'product_text_search' },
        brand: {
          type: 'text',
          analyzer: 'product_text',
          search_analyzer: 'product_text_search',
          fields: { keyword: { type: 'keyword' } },
        },
        type: { type: 'keyword' },
        category: { type: 'keyword' },
        modifier: { type: 'keyword' },
        color: { type: 'keyword' },
        price: { type: 'scaled_float', scaling_factor: 100 },
        rating: { type: 'half_float' },
        rating_count: { type: 'integer' },
        sold_30d: { type: 'integer' },
        in_stock: { type: 'boolean' },
      },
    },
  };
}
