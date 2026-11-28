import { Client } from '@elastic/elasticsearch';
import { ES_URL } from './config.js';

export function makeClient(node: string = ES_URL): Client {
  return new Client({ node, requestTimeout: 30_000, maxRetries: 2 });
}
