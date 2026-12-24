import type { Question, Category } from "./question";
export const weights: Record<Category, number> = {
  tech_gk: 25,
  concepts: 15,
  output: 20,
  debug: 20,
  case_study: 10,
  current_affairs: 10,
};
type History = ReadonlyMap<string, number>;
type Candidate = Pick<Question, "id" | "level" | "status" | "category" | "asOf" | "expiresAt">;
type Sprint<T extends Candidate> = {
  level: Question["level"];
  pool: readonly T[];
  recent: readonly Category[];
  today: string;
};
export function selectNextQuestion<T extends Candidate>(
  seen: History,
  { pool, level, recent, today }: Sprint<T>,
  random: () => number,
): T | null {
  const blocked = recent.length >= 2 && recent.at(-1) === recent.at(-2) ? recent.at(-1) : null;
  const eligible = pool.filter(
    (q) =>
      q.level === level &&
      q.status === "published" &&
      (!q.expiresAt || q.expiresAt > today) &&
      (!q.asOf || q.asOf <= today) &&
      q.category !== blocked,
  );
  if (!eligible.length) return null;
  // Unseen items tie for oldest. When all have appeared, use the earliest last visit.
  const age = (q: T) => seen.get(q.id) ?? -Infinity;
  const oldest = eligible.reduce((min, q) => Math.min(min, age(q)), Infinity);
  const groups = new Map<Category, T[]>();
  for (const q of eligible) {
    if (age(q) !== oldest) continue;
    const group = groups.get(q.category) ?? [];
    group.push(q);
    groups.set(q.category, group);
  }
  let draw = random() * Array.from(groups.keys()).reduce((n, c) => n + weights[c], 0);
  for (const [c, qs] of groups) {
    draw -= weights[c];
    if (draw < 0) return qs[Math.floor(random() * qs.length)];
  }
  return null;
}
