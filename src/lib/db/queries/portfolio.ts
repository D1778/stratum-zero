import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { database } from "../client";
import { work, attempts, userBadges, badges } from "../schema";
import { portfolio, handle, type Stats } from "@/lib/portfolio";
export const kind = "developerPortfolio";
export async function readPortfolio(key: string, owner = false) {
  if (!owner && !handle.safeParse(key).success) return null;
  const [row] = await database()
    .select({ id: work.userId, data: work.data, slug: work.slug })
    .from(work)
    .where(and(eq(work.kind, kind), owner ? eq(work.userId, key) : eq(work.slug, key)))
    .limit(1);
  if (!row) return null;
  const parsed = portfolio.safeParse(row.data[owner ? "draft" : "live"]);
  if (!owner && (!parsed.success || parsed.data.handle !== key)) return null;
  return { id: row.id, profile: parsed.data, slug: row.slug };
}
export async function stats(id: string): Promise<Stats> {
  const db = database();
  const accepted = and(eq(attempts.userId, id), eq(attempts.verdict, "Accepted"));
  const day = sql<number>`((now() at time zone 'UTC')::date - (${attempts.createdAt} at time zone 'UTC')::date)`;
  const [counts, langs, calendar, awards] = await Promise.all([
    db
      .select({ n: sql<number>`count(distinct ${attempts.problem})::int` })
      .from(attempts)
      .where(accepted),
    db
      .select({
        name: attempts.language,
        count: sql<number>`count(distinct ${attempts.problem})::int`,
      })
      .from(attempts)
      .where(accepted)
      .groupBy(attempts.language),
    db
      .select({ day, n: sql<number>`count(*)::int` })
      .from(attempts)
      .where(and(eq(attempts.userId, id), sql`${day} between 0 and 83`))
      .groupBy(day),
    db
      .select({ name: badges.name })
      .from(userBadges)
      .innerJoin(badges, eq(userBadges.badgeKey, badges.key))
      .where(eq(userBadges.userId, id)),
  ]);
  const days = Array<number>(84).fill(0);
  for (const d of calendar) days[83 - d.day] = d.n;
  return {
    solved: counts[0].n,
    languages: langs.sort((a, b) => b.count - a.count),
    days,
    badges: awards.map((x) => x.name),
  };
}
