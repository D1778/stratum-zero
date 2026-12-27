import { canStart, restartCost, type Restart } from "../../game/restart";
import "server-only";
import { and, eq, desc, sql, isNull, exists } from "drizzle-orm";
import {
  difficultyFor,
  gameKeys,
  RUN_WINDOW,
  redemption,
  validateResult,
  winningScore,
  type GameResult,
} from "../../game/minigame-rules";
import { randomInt } from "node:crypto";
import { database } from "../client";
import {
  badges,
  minigameRuns,
  profiles,
  questions,
  sprintItems,
  sprints,
  userBadges,
} from "../schema";
import { unpack } from "./questions";
import { checkAnswer, playerQuestion, shuffleOptions } from "../../game/check-answer";
import { selectNextQuestion } from "../../game/selection";
import { scoreAnswer } from "../../game/scoring";
import { evaluateBadges, tier } from "../../game/badges";
import { timeLimit, timing, outcome, INITIAL_LIVES } from "../../game/rules";

import type { Choice, State, Round, Stats, Feedback } from "../../game/sprint";
import type { Question } from "../../game/question";

type Tx = Parameters<Parameters<ReturnType<typeof database>["transaction"]>[0]>[0];
type Sprint = typeof sprints.$inferSelect;
type Item = typeof sprintItems.$inferSelect;
type Run = typeof minigameRuns.$inferSelect;

export class GameError extends Error {
  constructor(
    message: string,
    readonly status = 409,
  ) {
    super(message);
  }
}

function stats(s: Sprint): Stats {
  return {
    sprintId: s.id,
    level: s.level,
    score: s.score,
    livesLeft: s.lives,
    streak: s.streak,
    correctCount: s.correctCount,
    status: s.status,
  };
}

async function locked<T>(userId: string, fn: (tx: Tx) => Promise<T>) {
  return database().transaction(async (tx) => {
    // Serialize all writes per player, including simultaneous starts in two tabs.
    const [account] = await tx
      .select({ id: profiles.userId })
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .for("update");
    if (!account) throw new GameError("Player profile missing.", 404);
    return fn(tx);
  });
}

async function owned(tx: Tx, userId: string, id: string) {
  const [s] = await tx
    .select()
    .from(sprints)
    .where(and(eq(sprints.userId, userId), eq(sprints.id, id)));
  if (!s) throw new GameError("Sprint not found.", 404);
  return s;
}

async function active(tx: Tx, userId: string) {
  const [s] = await tx
    .select()
    .from(sprints)
    .where(and(eq(sprints.userId, userId), eq(sprints.status, "active")));
  return s;
}

export async function activeSprint(userId: string) {
  // A read-only visit needs no profile lock unless a redemption may have expired.
  // Re-read under the existing lock before making any changes.
  const db = database();
  const pendingRun = db
    .select({ id: minigameRuns.id })
    .from(sprintItems)
    .innerJoin(minigameRuns, eq(minigameRuns.sprintItemId, sprintItems.id))
    .where(and(eq(sprintItems.sprintId, sprints.id), isNull(minigameRuns.finishedAt)));
  const [row] = await db
    .select({
      sprint: sprints,
      pending: exists(pendingRun),
      attempted: db.$count(
        sprintItems,
        and(eq(sprintItems.sprintId, sprints.id), sql`${sprintItems.answeredAt} is not null`),
      ),
    })
    .from(sprints)
    .where(and(eq(sprints.userId, userId), eq(sprints.status, "active")))
    .limit(1);
  if (!row) return null;
  if (!row.pending) return { ...stats(row.sprint), attempted: Number(row.attempted) };
  return locked(userId, async (tx) => {
    const current = await active(tx, userId);
    if (!current) return null;
    const { s, item } = await reconcile(tx, current);
    return s.status === "active" ? { ...stats(s), attempted: answered(item) } : null;
  });
}

// Only the latest item may still be unanswered.
function answered(item?: Item) {
  return item ? item.position - (item.answeredAt ? 0 : 1) : 0;
}

export function start(userId: string, level: Question["level"], restart?: Restart) {
  return locked(userId, async (tx) => {
    const current = await active(tx, userId);
    const item = current ? await latest(tx, current.id) : undefined;
    const attempted = answered(item);
    if (!canStart(current ? { sprintId: current.id, attempted } : null, restart))
      throw new GameError("Sprint changed. Return to Levels to review your options.");
    if (current) {
      const now = new Date();
      // Close unfinished redemption without awarding completion on question ten.
      const closed =
        item?.isCorrect === false
          ? await tx
              .update(minigameRuns)
              .set({ won: false, finishedAt: now, data: { reason: "abandoned", score: 0 } })
              .where(
                and(eq(minigameRuns.sprintItemId, item.id), isNull(minigameRuns.finishedAt)),
              )
              .returning({ id: minigameRuns.id })
          : [];
      await tx
        .update(sprints)
        .set({
          status: "abandoned",
          endedAt: now,
          score: -restartCost(attempted),
          lives: current.lives - Number(closed.length > 0),
        })
        .where(eq(sprints.id, current.id));
    }
    await tx.update(profiles).set({ selectedLevel: level }).where(eq(profiles.userId, userId));
    const [created] = await tx
      .insert(sprints)
      .values({ userId, level, lives: INITIAL_LIVES })
      .returning();
    return stats(created);
  });
}

function snapshot(item: Item) {
  if (!item.questionSnapshot) throw new GameError("Question snapshot unavailable.");
  return item.questionSnapshot;
}

async function publicRound(item: Item): Promise<Round> {
  const q = snapshot(item);
  return {
    position: item.position,
    itemId: item.id,
    question: playerQuestion(q, item.optionOrder),
    timeLimitMs: item.timeLimitMs,
    servedAt: item.servedAt.getTime(),
    hintUsed: item.hintUsed,
    hasClue: !!q.hint,
    lines: q.code ? await (await import("../../game/highlight")).highlight(q.code) : undefined,
    serverNow: Date.now(),
  };
}

function feedback(s: Sprint, item: Item, run?: Run): Feedback {
  const { answer, explanation } = snapshot(item);
  const correctAnswer =
    "line" in answer ? answer : { optionIndex: item.optionOrder!.indexOf(answer.optionIndex) };
  return {
    ...stats(s),
    correct: !!item.isCorrect,
    correctAnswer,
    submission: item.submission,
    explanation,
    points: item.points,
    timedOut: item.timedOut,
    sprintEnded: s.status !== "active",
    minigame: run
      ? {
          runId: run.id,
          gameKey: run.gameKey,
          seed: run.seed,
          difficulty: run.difficulty,
          startedAt: run.startedAt.getTime(),
          serverNow: Date.now(),
          won: run.finishedAt ? !!run.won : null,
          redemptionPoints: run.won
            ? redemption(s.level, item.position, s.lives, true).points
            : 0,
        }
      : undefined,
  };
}

async function latest(tx: Tx, id: string) {
  const [item] = await tx
    .select()
    .from(sprintItems)
    .where(eq(sprintItems.sprintId, id))
    .orderBy(desc(sprintItems.position))
    .limit(1);
  return item;
}

export async function resume(userId: string, id: string): Promise<State> {
  const { s, item, run } = await locked(userId, async (tx) => {
    return reconcile(tx, await owned(tx, userId, id));
  });
  return {
    ...stats(s),
    current: item ? await publicRound(item) : null,
    feedback: item?.answeredAt ? feedback(s, item, run) : null,
  };
}

export async function next(userId: string, id: string) {
  const result = await locked(userId, async (tx) => {
    const { s, item: last, run } = await reconcile(tx, await owned(tx, userId, id));
    if (s.status !== "active") return null;
    if (run && !run.finishedAt) throw new GameError("Finish the mini-game first.");
    if (last && !last.answeredAt) return { item: last, s };
    const history = tx
      .select({
        id: sprintItems.questionId,
        when: sql<number>`max(extract(epoch from ${sprintItems.servedAt}))`
          .mapWith(Number)
          .as("seen_at"),
      })
      .from(sprintItems)
      .innerJoin(sprints, eq(sprintItems.sprintId, sprints.id))
      .where(and(eq(sprints.userId, userId), eq(sprints.level, s.level)))
      .groupBy(sprintItems.questionId)
      .as("history");
    // Send only selection metadata across the database connection. Fetch and
    // validate the winning question once, including its private answer.
    const pool = await tx
      .select({
        id: questions.id,
        category: questions.category,
        asOf: questions.asOf,
        expiresAt: questions.expiresAt,
        when: history.when,
      })
      .from(questions)
      .leftJoin(history, eq(history.id, questions.id))
      .where(and(eq(questions.level, s.level), eq(questions.status, "published")));
    const recent =
      last && last.position > 1
        ? await tx
            .select({
              category: sql<Question["category"]>`${sprintItems.questionSnapshot}->>'category'`,
            })
            .from(sprintItems)
            .where(eq(sprintItems.sprintId, id))
            .orderBy(desc(sprintItems.position))
            .limit(2)
        : [];
    const level = s.level as Question["level"];
    const today = new Date().toISOString().slice(0, 10);
    const selected = selectNextQuestion(
      new Map(pool.flatMap((r) => (r.when === null ? [] : [[r.id, r.when] as const]))),
      {
        pool: pool.map((r) => ({
          id: r.id,
          level,
          status: "published" as const,
          category: r.category,
          asOf: r.asOf ?? undefined,
          expiresAt: r.expiresAt ?? undefined,
        })),
        recent: recent.map((r) => r.category),
        today,
        level,
      },
      Math.random,
    );
    if (!selected)
      throw new GameError("No eligible questions are available. Try another level.", 422);
    const [row] = await tx
      .select()
      .from(questions)
      .where(
        and(
          eq(questions.id, selected.id),
          eq(questions.level, level),
          eq(questions.status, "published"),
          eq(questions.category, selected.category),
        ),
      );
    if (!row || (row.asOf && row.asOf > today) || (row.expiresAt && row.expiresAt <= today))
      throw new GameError("This question changed. Try again.");
    const q = unpack(row);
    const [item] = await tx
      .insert(sprintItems)
      .values({
        sprintId: id,
        questionId: q.id,
        position: (last?.position ?? 0) + 1,
        optionOrder: q.options ? shuffleOptions(Math.random) : null,
        timeLimitMs: timeLimit(s.level, q.type),
        servedAt: new Date(),
        questionSnapshot: q,
      })
      .returning();
    return { item, s };
  });
  if (!result) throw new GameError("Sprint ended.");
  return { ...stats(result.s), ...(await publicRound(result.item)) };
}

async function pending(tx: Tx, userId: string, id: string, itemId: string) {
  const s = await owned(tx, userId, id);
  const item = await latest(tx, id);
  if (!item || item.id !== itemId || item.answeredAt || s.status !== "active")
    throw new GameError("This question is no longer active.");
  return { s, item, q: snapshot(item) };
}

export function clue(userId: string, id: string, itemId: string) {
  return locked(userId, async (tx) => {
    const { s, item, q } = await pending(tx, userId, id, itemId);
    if (!q.hint) throw new GameError("No hint available.", 404);
    if (timing(item.servedAt.getTime(), Date.now(), item.timeLimitMs).timedOut)
      throw new GameError("Time has expired.");
    if (!item.hintUsed) {
      await tx.update(sprintItems).set({ hintUsed: true }).where(eq(sprintItems.id, item.id));
      await tx
        .update(sprints)
        .set({ hintsUsed: s.hintsUsed + 1 })
        .where(eq(sprints.id, id));
    }
    return { hint: q.hint };
  });
}

async function award(tx: Tx, s: Sprint) {
  const [fast] = await tx
    .select({ n: sql<number>`count(*)::int` })
    .from(sprintItems)
    .where(
      and(
        eq(sprintItems.sprintId, s.id),
        eq(sprintItems.isCorrect, true),
        sql`${sprintItems.timeTakenMs}*4<=${sprintItems.timeLimitMs}`,
      ),
    );
  const bugs = await tx
    .select({ ok: sprintItems.isCorrect })
    .from(sprintItems)
    .innerJoin(sprints, eq(sprintItems.sprintId, sprints.id))
    .where(
      and(
        eq(sprints.userId, s.userId),
        sql`${sprintItems.questionSnapshot}->>'type'='debugging' and ${sprintItems.answeredAt} is not null`,
      ),
    )
    .orderBy(desc(sprintItems.answeredAt))
    .limit(5);
  const keys = evaluateBadges({
    completed: s.status === "completed",
    level: s.level,
    correct: s.correctCount,
    hints: s.hintsUsed,
    debugStreak: bugs.every((b) => b.ok) ? bugs.length : 0,
    wins: s.minigamesWon,
    fast: fast.n,
  });
  if (keys.length)
    await tx
      .insert(userBadges)
      .values(keys.map((badgeKey) => ({ badgeKey, sprintId: s.id, userId: s.userId })))
      .onConflictDoNothing();
}

export function answer(
  userId: string,
  id: string,
  itemId: string,
  submission: Choice | null,
  received: number,
) {
  return locked(userId, async (tx) => {
    const { s, item, q } = await pending(tx, userId, id, itemId);
    const { elapsed, remainingMs, timedOut } = timing(
      item.servedAt.getTime(),
      received,
      item.timeLimitMs,
    );
    if (
      !timedOut &&
      (!submission ||
        "line" in submission !== (q.type === "debugging") ||
        ("line" in submission && !q.code?.source.split("\n")[submission.line - 1]?.trim()))
    )
      throw new GameError("Choose a valid answer.", 400);
    const correct = !timedOut && checkAnswer(q, submission, item.optionOrder);
    const { points, streak } = scoreAnswer(
      s.level,
      correct,
      s.streak,
      remainingMs,
      item.timeLimitMs,
      item.hintUsed,
    );
    // A wrong answer stays unresolved until the single redemption attempt is settled.
    const { lives, status } = correct
      ? outcome(item.position, s.lives, true, false)
      : { lives: s.lives, status: "active" as const };
    const correctCount = s.correctCount + Number(correct);
    const [marked] = await tx
      .update(sprintItems)
      .set({
        answeredAt: new Date(received),
        submission,
        timedOut,
        isCorrect: correct,
        points,
        timeTakenMs: elapsed,
      })
      .where(eq(sprintItems.id, item.id))
      .returning();
    let run: Run | undefined;
    if (!correct) {
      [run] = await tx
        .insert(minigameRuns)
        .values({
          sprintItemId: item.id,
          gameKey: gameKeys[randomInt(gameKeys.length)],
          difficulty: difficultyFor(s.level, randomInt(100)),
          seed: randomInt(2147483647),
          startedAt: new Date(),
        })
        .returning();
    }
    const [updated] = await tx
      .update(sprints)
      .set({
        lives,
        status,
        score: s.score + points,
        streak,
        maxStreak: Math.max(s.maxStreak, streak),
        correctCount,
        badgeTier: tier(status === "completed", correctCount),
        endedAt: status === "active" ? null : new Date(received),
      })
      .where(eq(sprints.id, id))
      .returning();
    if (points)
      await tx
        .update(profiles)
        .set({ totalPoints: sql`${profiles.totalPoints} + ${points}` })
        .where(eq(profiles.userId, userId));
    if (status !== "active" || (correct && (q.type === "debugging" || correctCount >= 5)))
      await award(tx, updated);
    return feedback(updated, marked, run);
  });
}

export function summary(userId: string, id: string) {
  return locked(userId, async (tx) => {
    const { s } = await reconcile(tx, await owned(tx, userId, id));
    if (s.status === "active") return null;
    const results = await tx
      .select({ correct: sprintItems.isCorrect, position: sprintItems.position })
      .from(sprintItems)
      .where(and(eq(sprintItems.sprintId, id), sql`${sprintItems.answeredAt} is not null`))
      .orderBy(sprintItems.position);
    const earned = await tx
      .select({ name: badges.name, key: badges.key, description: badges.description })
      .from(userBadges)
      .innerJoin(badges, eq(badges.key, userBadges.badgeKey))
      .where(and(eq(userBadges.userId, userId), eq(userBadges.sprintId, id)));
    return {
      ...stats(s),
      maxStreak: s.maxStreak,
      badgeTier: s.badgeTier,
      badges: earned,
      results,
      accuracy: results.length ? Math.round((100 * s.correctCount) / results.length) : 0,
    };
  }).then((value) => {
    if (!value) throw new GameError("Sprint is still active.");
    return value;
  });
}

// Call only under the player's profile lock. A result, expiry and level change share one write path.
async function settle(
  tx: Tx,
  s: Sprint,
  item: Item,
  run: Run,
  result: GameResult,
  at: number,
  reason: "played" | "expired" | "abandoned",
) {
  const { lives, status, points } = redemption(s.level, item.position, s.lives, result.won);
  const [closed] = await tx
    .update(minigameRuns)
    .set({
      won: result.won,
      finishedAt: new Date(at),
      data: { score: result.score, durationMs: result.durationMs, reason },
    })
    .where(eq(minigameRuns.id, run.id))
    .returning();
  const [updated] = await tx
    .update(sprints)
    .set({
      lives,
      status,
      score: s.score + points,
      streak: 0,
      minigamesWon: s.minigamesWon + Number(result.won),
      endedAt: status === "active" ? null : new Date(at),
      badgeTier: tier(status === "completed", s.correctCount),
    })
    .where(eq(sprints.id, s.id))
    .returning();
  if (points)
    await tx
      .update(profiles)
      .set({ totalPoints: sql`${profiles.totalPoints} + ${points}` })
      .where(eq(profiles.userId, s.userId));
  if (status !== "active" || updated.minigamesWon === 3) await award(tx, updated);
  return { s: updated, item, run: closed };
}

// Lazy expiry needs no cron process. Commit the loss before reporting a conflict to a late client.
async function reconcile(tx: Tx, s: Sprint, now = Date.now()) {
  const item = await latest(tx, s.id);
  const [run] =
    item?.isCorrect === false
      ? await tx.select().from(minigameRuns).where(eq(minigameRuns.sprintItemId, item.id))
      : [];
  if (s.status === "active" && run && !run.finishedAt) {
    const elapsed = now - run.startedAt.getTime();
    if (elapsed >= RUN_WINDOW)
      return settle(
        tx,
        s,
        item,
        run,
        { won: false, score: 0, durationMs: Math.min(RUN_WINDOW, Math.max(0, elapsed)) },
        Math.min(now, run.startedAt.getTime() + RUN_WINDOW),
        "expired",
      );
  }
  return { s, item, run };
}

export async function finishGame(
  userId: string,
  id: string,
  result: GameResult | { skip: true },
  received: number,
) {
  const resolved = await locked(userId, async (tx) => {
    const [row] = await tx
      .select({ s: sprints })
      .from(minigameRuns)
      .innerJoin(sprintItems, eq(sprintItems.id, minigameRuns.sprintItemId))
      .innerJoin(sprints, eq(sprints.id, sprintItems.sprintId))
      .where(and(eq(minigameRuns.id, id), eq(sprints.userId, userId)));
    if (!row) throw new GameError("Run not found.", 404);
    const { s, item, run } = await reconcile(tx, row.s, received);
    if (s.status !== "active" || !run || run.id !== id || run.finishedAt) return null;
    const elapsed = received - run.startedAt.getTime();
    if ("skip" in result) {
      // A deliberate forfeit has no minimum play time and can never award points.
      const done = await settle(
        tx,
        s,
        item,
        run,
        { won: false, score: 0, durationMs: Math.max(0, elapsed) },
        received,
        "abandoned",
      );
      return { ...feedback(done.s, item, done.run), redemptionPoints: 0 };
    }
    const target = winningScore(run.gameKey, run.difficulty, run.seed);
    if (
      !validateResult(result, elapsed, false) ||
      result.score > target ||
      result.won !== (result.score === target)
    )
      throw new GameError("Invalid result or elapsed time.", 400);
    const done = await settle(tx, s, item, run, result, received, "played");
    return { ...feedback(done.s, item, done.run), redemptionPoints: done.s.score - s.score };
  });
  if (!resolved) throw new GameError("This run has ended. Reload to see your result.");
  return resolved;
}
