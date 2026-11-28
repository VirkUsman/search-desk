const url = process.env.ES_URL ?? 'http://localhost:9200';

// Waits for the cluster so the first test file does not fail on a cold start.
export default async function setup(): Promise<void> {
  const deadline = Date.now() + 120_000;
  let last = '';
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${url}/_cluster/health?wait_for_status=yellow&timeout=5s`);
      if (res.ok) return;
      last = `HTTP ${res.status}`;
    } catch (err) {
      last = String(err);
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Elasticsearch at ${url} did not become ready: ${last}`);
}
