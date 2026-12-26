import { chatList } from "./mentor";
import "server-only";
import { and, eq, desc, gte, sql } from "drizzle-orm";
import { database } from "../client";
import { profiles, work, attempts, posts } from "../schema";
import { daily, problems, publicTask } from "../../studio/problems";
import { progression, day, xp, type Language, type Verdict } from "../../studio/common";
import { remoteEnabled } from "../../studio/judge";
import { findProfile, syncProfile } from "./profiles";
import { isAdmin, type Identity } from "../../auth/profile";
export async function studioData(
  view: string,
  slug: string | undefined,
  user: Identity & { email: string; emailVerified: boolean },
) {
  const db = database(),
    id = user.id,
    now = new Date();
  const monday = new Date(day(now));
  monday.setUTCDate(monday.getUTCDate() - ((now.getUTCDay() + 6) % 7));
  const score = sql<number>`sum(${work.points})::integer`;
  const problem = view === "code" ? problems.find((p) => p.slug === slug) : undefined;
  const today = daily(now);
  const admin = isAdmin(user, process.env.ADMIN_EMAILS);
  const [saved, log, history, leaders, feed, personal, chats] = await Promise.all([
    findProfile(id),
    db
      .select({
        kind: work.kind,
        slug: work.slug,
        points: work.points,
        createdAt: work.createdAt,
      })
      .from(work)
      .where(
        and(
          eq(work.userId, id),
          view === "community"
            ? undefined
            : sql`${work.kind} not in ('vote','report','follow','note')`,
        ),
      )
      .orderBy(desc(work.createdAt)),
    problem
      ? db
          .select({
            source: attempts.source,
            verdict: attempts.verdict,
            language: attempts.language,
            passed: attempts.passed,
            total: attempts.total,
            ms: attempts.ms,
            createdAt: attempts.createdAt,
          })
          .from(attempts)
          .where(and(eq(attempts.userId, id), eq(attempts.problem, problem.slug)))
          .orderBy(desc(attempts.createdAt))
          .limit(15)
      : [],
    view === "contests"
      ? db
          .select({ name: profiles.displayName, player: work.userId, score })
          .from(work)
          .innerJoin(profiles, eq(profiles.userId, work.userId))
          .where(and(gte(work.createdAt, monday), eq(work.kind, "solve")))
          .groupBy(profiles.displayName, work.userId)
          .orderBy(desc(score), profiles.displayName)
          .limit(50)
      : [],
    view === "community"
      ? db
          .select({
            name: profiles.displayName,
            player: posts.userId,
            id: posts.id,
            topic: posts.topic,
            body: posts.body,
            parent: posts.parent,
            date: posts.createdAt,
            votes: sql<number>`(select count(*)::int from studio_work w where w.kind='vote' and w.slug=${posts.id}::text)`,
            reports: admin
              ? sql<number>`(select count(*)::int from studio_work w where w.kind='report' and w.slug=${posts.id}::text)`
              : sql<number>`0`,
          })
          .from(posts)
          .innerJoin(profiles, eq(profiles.userId, posts.userId))
          .orderBy(desc(posts.createdAt))
          .limit(100)
      : [],
    view === "interview"
      ? db
          .select({ slug: work.slug, data: work.data })
          .from(work)
          .where(and(eq(work.userId, id), eq(work.kind, "note")))
      : [],
    view === "mentor" ? chatList(id) : [],
  ]);
  let profile = saved;
  if (!profile) {
    await syncProfile(user, undefined);
    profile = await findProfile(id);
  }
  const earned = log.filter((l) => l.points > 0);
  const slugs = (kind: string) => log.filter((l) => l.kind === kind).map((l) => l.slug);
  return {
    id,
    admin,
    name: profile.displayName,
    classic: profile.totalPoints,
    view,
    slug,
    stats: progression(
      earned.reduce((s, l) => s + l.points, 0),
      earned.map((l) => day(l.createdAt)),
      now,
    ),
    daily: { name: today.name, slug: today.slug, level: today.level },
    today: day(now),
    solved: slugs("solve"),
    stars: slugs("bookmark"),
    completed: slugs("drill").map(Number),
    mistakes: slugs("mistake").map(Number),
    wins: slugs("win").length,
    weekly: earned
      .filter((l) => l.kind === "solve" && l.createdAt >= monday)
      .reduce((s, v) => s + v.points, 0),
    monday: day(monday),
    todayPoints: earned
      .filter((l) => day(l.createdAt) === day(now))
      .reduce((s, l) => s + l.points, 0),
    catalog:
      (view === "code" && !problem) || view === "campaign"
        ? problems.map(({ name, slug, level, topic, variant }) => ({
            name,
            slug,
            level,
            topic,
            variant,
          }))
        : [],
    problem: problem ? publicTask(problem) : null,
    history,
    leaders,
    feed,
    personal,
    votes: slugs("vote"),
    following: slugs("follow"),
    reports: slugs("report"),
    chats,
    ai: !!process.env.GEMINI_API_KEY?.trim(),
    remote: remoteEnabled(),
  };
}
export type StudioData = Awaited<ReturnType<typeof studioData>>;
export async function accept(
  userId: string,
  task: (typeof problems)[number],
  language: Language,
  source: string,
  result: Verdict,
) {
  return database().transaction(async (tx) => {
    const { verdict, passed, total, ms } = result;
    await tx
      .insert(attempts)
      .values({ userId, problem: task.slug, language, source, verdict, passed, total, ms });
    if (verdict !== "Accepted") return 0;
    const points = xp[task.level - 1];
    const rows = await tx
      .insert(work)
      .values({ userId, kind: "solve", slug: task.slug, points })
      .onConflictDoNothing()
      .returning();
    return rows.length ? points : 0;
  });
}
export async function award(userId: string, id: number, correct: boolean) {
  const slug = String(id);
  if (!correct) {
    await mark(userId, "mistake", slug, true);
    return 0;
  }
  return database().transaction(async (tx) => {
    await tx
      .delete(work)
      .where(and(eq(work.userId, userId), eq(work.kind, "mistake"), eq(work.slug, slug)));
    const rows = await tx
      .insert(work)
      .values({ userId, kind: "drill", slug: String(id), points: 5 })
      .onConflictDoNothing()
      .returning();
    return rows.length ? 5 : 0;
  });
}
export async function mark(
  userId: string,
  kind: string,
  slug: string,
  on: boolean,
  body?: string,
) {
  const db = database();
  if (!on) {
    await db
      .delete(work)
      .where(and(eq(work.userId, userId), eq(work.slug, slug), eq(work.kind, kind)));
    return true;
  }
  if (kind === "vote" || kind === "report") {
    const [p] = await db.select({ id: posts.id }).from(posts).where(eq(posts.id, slug));
    if (!p) return false;
  }
  if (kind === "follow") {
    const [p] = await db
      .select({ id: profiles.userId })
      .from(profiles)
      .where(eq(profiles.userId, slug));
    if (!p || slug === userId) return false;
  }
  const data = body ? { body } : {};
  await db
    .insert(work)
    .values({ userId, kind, slug, data })
    .onConflictDoUpdate({ target: [work.userId, work.kind, work.slug], set: { data } });
  return true;
}
export async function publish(userId: string, topic: string, body: string, parent?: string) {
  const db = database();
  if (parent) {
    const [p] = await db.select().from(posts).where(eq(posts.id, parent));
    if (!p || p.parent) return false;
    topic = p.topic;
  }
  await db.insert(posts).values({ userId, topic, body, parent });
  return true;
}
export async function erase(id: string, userId: string, admin: boolean) {
  return database().transaction(async (tx) => {
    const [p] = await tx
      .delete(posts)
      .where(and(eq(posts.id, id), admin ? undefined : eq(posts.userId, userId)))
      .returning();
    return !!p;
  });
}
