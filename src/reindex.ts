import type { Client } from '@elastic/elasticsearch';
import { createIndex, currentIndices, nextIndexName } from './indexer.js';
import type { IndexOptions } from './mapping.js';

export interface ReindexResult {
  from: string[];
  to: string;
  docs: number;
}

/**
 * Builds the next version of the index beside the live one, copies the
 * documents across, checks the count, and only then moves the alias. The two
 * alias actions go in one request, so a search sees the old index or the new
 * one and never neither. Searches use the alias name throughout.
 *
 * Nothing here stops two reindexes running at once; the second to finish wins
 * the alias and the first one's index is left behind. Run one at a time.
 */
export async function reindex(client: Client, alias: string, opts?: IndexOptions): Promise<ReindexResult> {
  const from = await currentIndices(client, alias);
  if (from.length === 0) throw new Error(`alias ${alias} points at nothing, seed it first`);
  const to = nextIndexName(alias, from);

  await createIndex(client, to, opts);
  try {
    const res = await client.reindex({
      source: { index: from },
      dest: { index: to },
      refresh: true,
      wait_for_completion: true,
    });
    if (res.failures?.length) throw new Error(`reindex failures: ${JSON.stringify(res.failures[0])}`);

    const [before, after] = await Promise.all([
      client.count({ index: alias }),
      client.count({ index: to }),
    ]);
    if (before.count !== after.count) {
      throw new Error(`document count differs: ${before.count} in the live index, ${after.count} in ${to}`);
    }

    await client.indices.updateAliases({
      actions: [...from.map((index) => ({ remove: { index, alias } })), { add: { index: to, alias } }],
    });
    await client.indices.delete({ index: from });
    return { from, to, docs: after.count };
  } catch (err) {
    // The alias has not moved, so the live index is untouched. Drop the half built one.
    await client.indices.delete({ index: to, ignore_unavailable: true });
    throw err;
  }
}
