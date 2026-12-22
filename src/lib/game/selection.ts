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
type Sprint = {
  level: Question["level"];
  pool: readonly Question[];
  recent: readonly Category[];
  today: string;
};
export function selectNextQuestion(
  seen: History,
  { pool, level, recent, today }: Sprint,
  random: () => number,
): Question | null {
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
  const age = (q: Question) => seen.get(q.id) ?? -Infinity;
  const oldest = eligible.reduce((min, q) => Math.min(min, age(q)), Infinity);
  const groups = new Map<Category, Question[]>();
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
