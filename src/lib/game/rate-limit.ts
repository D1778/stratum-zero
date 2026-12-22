// Per server instance on Vercel. Each action has a separate sliding window per player.
const recent = new Map<string, number[]>();
let sweep = 0;
export function allowRequest(key: string, now: number) {
  if (now >= sweep) {
    for (const [id, times] of recent) if (times.at(-1)! <= now - 10000) recent.delete(id);
    sweep = now + 10000;
  }
  const times = (recent.get(key) ?? []).filter((t) => t > now - 10000);
  if (times.length >= 10) return false;
  times.push(now);
  recent.set(key, times);
  return true;
}
