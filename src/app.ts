import type { Client } from '@elastic/elasticsearch';
import Fastify, { type FastifyInstance } from 'fastify';
import { currentIndices } from './indexer.js';
import { reindex } from './reindex.js';
import { search, type SortKey } from './search.js';
import { suggest } from './suggest.js';

export interface AppDeps {
  client: Client;
  alias: string;
  /** When set, POST /admin/reindex needs `Authorization: Bearer <token>`. */
  adminToken?: string;
}

const list = { type: 'array', items: { type: 'string' }, maxItems: 20 } as const;

interface SearchQuery {
  q?: string;
  category?: string[];
  brand?: string[];
  color?: string[];
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sort?: SortKey;
  size?: number;
  after?: string;
}

export function buildApp({ client, alias, adminToken }: AppDeps): FastifyInstance {
  // Fastify's validator strips unknown query parameters by default, which would
  // let `?nope=1` through. Keep them so additionalProperties: false can refuse.
  const app = Fastify({ logger: false, ajv: { customOptions: { removeAdditional: false, coerceTypes: 'array' } } });

  app.get('/health', async (_req, reply) => {
    try {
      const indices = await currentIndices(client, alias);
      return { ok: true, alias, indices };
    } catch (err) {
      return reply.code(503).send({ ok: false, error: String(err) });
    }
  });

  app.get<{ Querystring: SearchQuery }>(
    '/search',
    {
      schema: {
        querystring: {
          type: 'object',
          additionalProperties: false,
          properties: {
            q: { type: 'string', maxLength: 200 },
            category: list,
            brand: list,
            color: list,
            minPrice: { type: 'number', minimum: 0 },
            maxPrice: { type: 'number', minimum: 0 },
            inStock: { type: 'boolean' },
            sort: { type: 'string', enum: ['relevance', 'price_asc', 'price_desc', 'rating'] },
            size: { type: 'integer', minimum: 1, maximum: 100 },
            after: { type: 'string', maxLength: 500 },
          },
        },
      },
    },
    async (req, reply) => {
      try {
        return await search(client, alias, req.query);
      } catch (err) {
        if (err instanceof Error && err.message === 'invalid cursor') {
          return reply.code(400).send({ error: 'invalid cursor' });
        }
        throw err;
      }
    },
  );

  app.get<{ Querystring: { q?: string; size?: number } }>(
    '/suggest',
    {
      schema: {
        querystring: {
          type: 'object',
          additionalProperties: false,
          properties: { q: { type: 'string', maxLength: 100 }, size: { type: 'integer', minimum: 1, maximum: 20 } },
        },
      },
    },
    async (req) => ({ suggestions: await suggest(client, alias, req.query.q ?? '', req.query.size) }),
  );

  app.post<{ Body: { synonyms?: string[] } | undefined }>(
    '/admin/reindex',
    {
      schema: {
        body: {
          type: ['object', 'null'],
          additionalProperties: false,
          properties: { synonyms: { type: 'array', maxItems: 500, items: { type: 'string', maxLength: 200 } } },
        },
      },
    },
    async (req, reply) => {
      if (adminToken && req.headers.authorization !== `Bearer ${adminToken}`) {
        return reply.code(401).send({ error: 'unauthorized' });
      }
      try {
        const synonyms = req.body?.synonyms;
        return await reindex(client, alias, synonyms ? { synonyms } : undefined);
      } catch (err) {
        return reply.code(500).send({ error: String(err instanceof Error ? err.message : err) });
      }
    },
  );

  return app;
}
