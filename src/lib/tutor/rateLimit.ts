/**
 * In-memory hourly limits to stop a public endpoint from running up an API bill.
 * Per server instance: move to shared storage if you scale beyond one.
 */
const WINDOW = 60 * 60 * 1000;
const hits = new Map<string, number[]>();

function recent(key: string, now: number): number[] {
  return (hits.get(key) ?? []).filter((t) => now - t < WINDOW);
}

export function allowRequest(client: string, limits: { perClient: number; global: number }, now = Date.now()): boolean {
  // Check the global cap first and store nothing for refused requests, so memory stays bounded.
  const everyone = recent("*", now);
  if (everyone.length >= limits.global) return false;
  const key = `client:${client.slice(0, 64)}`;
  const mine = recent(key, now);
  if (mine.length >= limits.perClient) return false;
  hits.set("*", [...everyone, now]);
  hits.set(key, [...mine, now]);
  if (hits.size > 5000) {
    for (const [k, list] of hits) if (!list.some((t) => now - t < WINDOW)) hits.delete(k);
  }
  return true;
}

export function resetLimits() {
  hits.clear();
}
