import "server-only";
import { and, asc, count, desc, eq, gte, sql } from "drizzle-orm";
import type { z } from "zod";
import { pageSize, weekStart, type filters, type settings } from "../../validation/player";
import { database } from "../client";
import { profiles, badges, userBadges, sprints } from "../schema";
import { activeSprint } from "./sprints";

export async function updateProfile(userId: string, changes: z.infer<typeof settings>) {
  return database().transaction(async (tx) => {
    const [updated] = await tx
      .update(profiles)
      .set(changes)
      .where(eq(profiles.userId, userId))
      .returning();
    return updated;
  });
}

export async function playerOverview(userId: string, page = 1) {
  // Resolve an expired redemption before reading the history and its totals.
  const active = await activeSprint(userId);
  const db = database();
  const owner = eq(sprints.userId, userId);
  const [[profile], [stats], cabinet, history] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.userId, userId)),
    db
      .select({
        total: count(),
        completed: sql<number>`count(*) filter(where ${sprints.status}='completed')::int`,
        correct: sql<number>`coalesce(sum(${sprints.correctCount}),0)::int`,
        bestStreak: sql<number>`coalesce(max(${sprints.maxStreak}),0)::int`,
        gold: sql<number>`count(*) filter(where ${sprints.badgeTier}='gold')::int`,
        silver: sql<number>`count(*) filter(where ${sprints.badgeTier}='silver')::int`,
        bronze: sql<number>`count(*) filter(where ${sprints.badgeTier}='bronze')::int`,
      })
      .from(sprints)
      .where(owner),
    db
      .select({
        key: badges.key,
        name: badges.name,
        description: badges.description,
        earnedAt: userBadges.earnedAt,
      })
      .from(badges)
      .leftJoin(
        userBadges,
        and(eq(badges.key, userBadges.badgeKey), eq(userBadges.userId, userId)),
      )
      .orderBy(sql`${userBadges.earnedAt} desc nulls last`, asc(badges.name)),
    db
      .select({
        id: sprints.id,
        level: sprints.level,
        status: sprints.status,
        score: sprints.score,
        correct: sprints.correctCount,
        badgeTier: sprints.badgeTier,
        startedAt: sprints.startedAt,
        endedAt: sprints.endedAt,
      })
      .from(sprints)
      .where(owner)
      .orderBy(desc(sprints.startedAt), desc(sprints.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
  ]);
  return {
    profile,
    stats,
    badges: cabinet,
    history,
    page,
    pages: Math.ceil(stats.total / pageSize),
    active,
  };
}

// Rank the entire field before cutting it to 50. Use a stable order for ties,
// with shared ranks. Only the requesting player's row is flagged.
export async function standings(userId: string, { level, range }: z.infer<typeof filters>) {
  const db = database();
  const totals = db.$with("totals").as(
    db
      .select({
        player: sprints.userId,
        points: sql<number>`sum(${sprints.score})`.mapWith(Number).as("points"),
        runs: sql<number>`count(*) filter(where ${sprints.status}='completed')::int`.as("runs"),
      })
      .from(sprints)
      .where(
        and(
          eq(sprints.level, level),
          sql`(${sprints.status}='completed' or (${sprints.status}='abandoned' and ${sprints.score}<0))`,
          range === "week" ? gte(sprints.endedAt, weekStart(new Date())) : undefined,
        ),
      )
      .groupBy(sprints.userId),
  );
  const ranked = db.$with("ranked").as(
    db
      .select({
        player: totals.player,
        points: totals.points,
        runs: totals.runs,
        place: sql<number>`rank() over (order by ${totals.points} desc)`
          .mapWith(Number)
          .as("place"),
        slot: sql<number>`row_number() over (order by ${totals.points} desc, ${totals.player})`
          .mapWith(Number)
          .as("slot"),
      })
      .from(totals),
  );
  const rows = await db
    .with(totals, ranked)
    .select({
      rank: ranked.place,
      slot: ranked.slot,
      displayName: profiles.displayName,
      points: ranked.points,
      completed: ranked.runs,
      mine: sql<boolean>`${ranked.player} = ${userId}`,
    })
    .from(ranked)
    .innerJoin(profiles, eq(profiles.userId, ranked.player))
    .where(sql`${ranked.slot} <= 50 or ${ranked.player} = ${userId}`)
    .orderBy(asc(ranked.slot));
  const mine = rows.find((r) => r.mine) ?? null;
  return { level, range, entries: rows.slice(0, 50), myRank: mine?.rank ?? null, me: mine };
}
