import { writeFileSync } from 'node:fs';
import { generateCatalogue } from '../src/catalogue.js';
import { makeClient } from '../src/client.js';
import { dropAll, seed } from '../src/indexer.js';
import { evaluate, liveSearcher } from './evaluate.js';

// Writes relevance/baseline.json from a fresh index. Run it on purpose, after
// a change you have looked at, never to make a red test go away.
const alias = 'sdesk-relevance-record';
const client = makeClient();
const products = generateCatalogue();
await dropAll(client, alias);
await seed(client, alias, products);
const report = await evaluate(liveSearcher(client, alias), products);
await dropAll(client, alias);
await client.close();

const round = (n: number) => Math.round(n * 10000) / 10000;
const baseline = {
  precisionAt5: round(report.precisionAt5),
  ndcgAt10: round(report.ndcgAt10),
  queries: Object.fromEntries(report.queries.map((q) => [q.q, round(q.ndcgAt10)])),
};
writeFileSync(new URL('./baseline.json', import.meta.url), `${JSON.stringify(baseline, null, 2)}\n`);
console.log(`precision@5 ${baseline.precisionAt5}  nDCG@10 ${baseline.ndcgAt10}  over ${report.queries.length} queries`);
for (const q of report.queries.filter((x) => x.ndcgAt10 < 0.9)) console.log(`  ${q.ndcgAt10.toFixed(3)}  ${q.q}`);
