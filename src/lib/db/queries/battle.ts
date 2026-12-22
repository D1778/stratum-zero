import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { and, eq, ne, isNull, gt, or, sql } from "drizzle-orm";
import { rooms, work } from "../schema";
import { database } from "../client";
import { drill } from "../../studio/drills";
import { trackCount, type Battle } from "../../studio/common";
type Room = typeof rooms.$inferSelect;
type Action = {
  action: "private" | "match" | "join" | "check" | "answer" | "leave";
  code?: string;
  index?: number;
  choice?: number;
};
export async function battle(id: string, a: Action): Promise<Battle | null> {
  return database().transaction(async (tx) => {
    const cutoff = new Date(Date.now() - 600000);
    let room: Room | undefined;
    if (a.action === "private" || a.action === "match") {
      await tx.execute(sql`select pg_advisory_xact_lock(204517)`);
      [room] = await tx
        .select()
        .from(rooms)
        .where(
          and(
            eq(rooms.mode, a.action),
            gt(rooms.createdAt, cutoff),
            isNull(rooms.endedAt),
            isNull(rooms.opponent),
            a.action === "private" ? eq(rooms.userId, id) : undefined,
          ),
        )
        .orderBy(rooms.createdAt)
        .limit(1)
        .for("update");
      if (!room)
        [room] = await tx
          .insert(rooms)
          .values({
            code: randomBytes(5).toString("hex").toUpperCase(),
            userId: id,
            mode: a.action,
            level: 1,
            tasks: Array.from(
              { length: 5 },
              () => randomInt(trackCount) + "-" + randomInt(50, 300),
            ),
          })
          .returning();
    } else {
      [room] = await tx
        .select()
        .from(rooms)
        .where(
          and(
            eq(rooms.code, a.code ?? ""),
            a.action === "join" ? undefined : or(eq(rooms.userId, id), eq(rooms.opponent, id)),
          ),
        )
        .for("update");
    }
    if (!room) return null;
    const host = room.userId === id;
    const now = new Date();
    if (!room.startedAt && room.createdAt < cutoff) return null;
    if (!host && room.opponent !== id) {
      if (room.endedAt || room.opponent || (a.action !== "join" && a.action !== "match"))
        return null;
      [room] = await tx
        .update(rooms)
        .set({ opponent: id, startedAt: now })
        .where(eq(rooms.code, room.code))
        .returning();
    }
    const remaining = room.startedAt
      ? Math.max(0, 90 - Math.floor((now.getTime() - room.startedAt.getTime()) / 1000))
      : 90;
    const answers = host ? room.hostAnswers : room.guestAnswers,
      other = host ? room.guestAnswers : room.hostAnswers;
    const get = (i: number) => {
      const [n, s] = room!.tasks[i].split("-").map(Number);
      return drill(n, s);
    };
    if (a.action === "leave" && !room.startedAt && !room.endedAt) {
      await tx.delete(rooms).where(eq(rooms.code, room.code));
      return null;
    }
    if (!room.endedAt && room.startedAt) {
      if (
        a.action === "answer" &&
        remaining &&
        answers.length === a.index &&
        a.choice !== undefined &&
        answers.length < 5
      ) {
        const d = get(answers.length),
          right = d.card.choices[a.choice] === d.answer;
        answers.push(a.choice);
        if (host) room.hostScore += +right;
        else room.guestScore += +right;
      }
      if (!remaining || (answers.length === 5 && other.length === 5)) {
        room.endedAt = now;
        if (room.hostScore !== room.guestScore)
          await tx
            .insert(work)
            .values({
              kind: "win",
              userId: room.hostScore > room.guestScore ? room.userId : room.opponent!,
              slug: room.code,
              points: 30,
            })
            .onConflictDoNothing();
      }
      if (a.action === "answer" || room.endedAt) {
        const { hostAnswers, guestAnswers, hostScore, guestScore, endedAt } = room;
        await tx
          .update(rooms)
          .set({ hostAnswers, guestAnswers, hostScore, guestScore, endedAt })
          .where(eq(rooms.code, room.code));
      }
    }
    const mine = host ? room.hostScore : room.guestScore,
      theirs = host ? room.guestScore : room.hostScore;
    const state = room.endedAt ? "finished" : room.startedAt ? "live" : "waiting";
    return {
      code: room.code,
      mode: room.mode,
      state,
      remaining,
      mine,
      theirs,
      done: answers.length,
      otherDone: other.length,
      card:
        state === "live" && answers.length < 5
          ? { ...get(answers.length).card, id: answers.length }
          : null,
      outcome: room.endedAt
        ? mine === theirs
          ? "Draw"
          : mine > theirs
            ? "Victory · +30 XP"
            : "Defeat"
        : undefined,
    };
  });
}
