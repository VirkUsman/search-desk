import { readFileSync } from 'node:fs';
import type { Report } from './evaluate.js';

export interface Baseline {
  precisionAt5: number;
  ndcgAt10: number;
  queries: Record<string, number>;
}

export const TOLERANCE = 0.001;
/** One query may move this much before it is reported on its own. */
export const QUERY_DROP = 0.1;

export function loadBaseline(): Baseline {
  return JSON.parse(readFileSync(new URL('./baseline.json', import.meta.url), 'utf8')) as Baseline;
}

/** Returns one line per way the report is worse than the baseline. Empty means no regression. */
export function regressions(report: Report, base: Baseline): string[] {
  const out: string[] = [];
  if (report.precisionAt5 < base.precisionAt5 - TOLERANCE) {
    out.push(`precision@5 ${report.precisionAt5.toFixed(4)} is below the baseline ${base.precisionAt5}`);
  }
  if (report.ndcgAt10 < base.ndcgAt10 - TOLERANCE) {
    out.push(`nDCG@10 ${report.ndcgAt10.toFixed(4)} is below the baseline ${base.ndcgAt10}`);
  }
  for (const q of report.queries) {
    const was = base.queries[q.q];
    if (was === undefined) out.push(`"${q.q}" has no recorded baseline`);
    else if (q.ndcgAt10 < was - QUERY_DROP) out.push(`"${q.q}" nDCG@10 fell from ${was} to ${q.ndcgAt10.toFixed(4)}`);
  }
  return out;
}
