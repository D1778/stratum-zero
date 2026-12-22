import "server-only";
import { and, eq, desc, sql } from "drizzle-orm";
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
import { highlight } from "../../game/highlight";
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

export async function activeSprint(userId: string) {
  const [s] = await database()
    .select()
    .from(sprints)
    .where(and(eq(sprints.userId, userId), eq(sprints.status, "active")));
  return s ? stats(s) : null;
}

export function start(userId: string, level: Question["level"]) {
  return locked(userId, async (tx) => {
    const [s] = await tx
      .select()
      .from(sprints)
      .where(and(eq(sprints.userId, userId), eq(sprints.status, "active")));
    if (s?.level === level) return stats(s);
    if (s)
      await tx
        .update(sprints)
        .set({ status: "abandoned", endedAt: new Date() })
        .where(eq(sprints.id, s.id));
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
    lines: q.code ? await highlight(q.code) : undefined,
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
          won: false,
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
    const s = await owned(tx, userId, id);
    const item = await latest(tx, id);
    const [run] =
      item?.isCorrect === false
        ? await tx.select().from(minigameRuns).where(eq(minigameRuns.sprintItemId, item.id))
        : [];
    return { s, item, run };
  });
  return {
    ...stats(s),
    current: item ? await publicRound(item) : null,
    feedback: item?.answeredAt ? feedback(s, item, run) : null,
  };
}

export async function next(userId: string, id: string) {
  const { item, s } = await locked(userId, async (tx) => {
    const s = await owned(tx, userId, id);
    if (s.status !== "active") throw new GameError("Sprint ended.");
    const last = await latest(tx, id);
    if (last && !last.answeredAt) return { item: last, s };
    if (last?.isCorrect === false) {
      const [run] = await tx
        .select()
        .from(minigameRuns)
        .where(eq(minigameRuns.sprintItemId, last.id));
      if (run && !run.finishedAt) throw new GameError("Finish the mini-game first.");
    }
    const pool = await tx
      .select()
      .from(questions)
      .where(and(eq(questions.level, s.level), eq(questions.status, "published")));
    const history = await tx
      .select({
        id: sprintItems.questionId,
        when: sql<number>`max(extract(epoch from ${sprintItems.servedAt}))`.mapWith(Number),
      })
      .from(sprintItems)
      .innerJoin(sprints, eq(sprintItems.sprintId, sprints.id))
      .where(and(eq(sprints.userId, userId), eq(sprints.level, s.level)))
      .groupBy(sprintItems.questionId);
    const recent = last
      ? await tx
          .select({ q: sprintItems.questionSnapshot })
          .from(sprintItems)
          .where(eq(sprintItems.sprintId, id))
          .orderBy(desc(sprintItems.position))
          .limit(2)
      : [];
    const q = selectNextQuestion(
      new Map(history.map((r) => [r.id, r.when])),
      {
        pool: pool.map(unpack),
        recent: recent.flatMap((x) => (x.q ? [x.q.category] : [])),
        today: new Date().toISOString().slice(0, 10),
        level: s.level as Question["level"],
      },
      Math.random,
    );
    if (!q) throw new GameError("No eligible questions are available. Try another level.", 422);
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
  return { ...stats(s), ...(await publicRound(item)) };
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
    const { lives, status } = outcome(item.position, s.lives, correct, false);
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
      // TODO Phase 6: start a playable redemption run. Phase 4 immediately resolves it as a loss.
      const games = ["binary-blitz", "bug-smash", "type-sprint"] as const;
      [run] = await tx
        .insert(minigameRuns)
        .values({
          sprintItemId: item.id,
          gameKey: games[randomInt(3)],
          difficulty: "easy",
          seed: randomInt(2147483647),
          startedAt: new Date(received),
          finishedAt: new Date(received),
          won: false,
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
  return database().transaction(async (tx) => {
    const s = await owned(tx, userId, id);
    if (s.status === "active") throw new GameError("Sprint is still active.");
    const results = await tx
      .select({ correct: sprintItems.isCorrect, position: sprintItems.position })
      .from(sprintItems)
      .where(eq(sprintItems.sprintId, id))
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
  });
}
