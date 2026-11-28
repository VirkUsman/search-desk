import { generateCatalogue } from '../src/catalogue.js';
import { makeClient } from '../src/client.js';
import { dropAll, seed } from '../src/indexer.js';
import { search } from '../src/search.js';
import { JUDGMENTS, gradeOf } from './judgments.js';

// Prints the top results and grades for the queries named on the command line.
const alias = 'sdesk-relevance-show';
const client = makeClient();
const products = generateCatalogue();
await dropAll(client, alias);
await seed(client, alias, products);
for (const q of process.argv.slice(2)) {
  const j = JUDGMENTS.find((x) => x.q === q);
  const r = await search(client, alias, { q, size: 10 });
  console.log(`\n${q}  (${r.total} hits)`);
  for (const h of r.hits) console.log(`  g${j ? gradeOf(j, h.product) : '?'}  ${h.score?.toFixed(2)}  ${h.product.in_stock ? 'in ' : 'OUT'}  sold ${String(h.product.sold_30d).padStart(3)}  ${h.product.title}`);
}
await dropAll(client, alias);
await client.close();
