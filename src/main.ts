import { buildApp } from './app.js';
import { makeClient } from './client.js';
import { ALIAS, PORT } from './config.js';

const app = buildApp({ client: makeClient(), alias: ALIAS });
await app.listen({ port: PORT, host: '0.0.0.0' });
console.log(`search-desk listening on ${PORT}, alias ${ALIAS}`);
