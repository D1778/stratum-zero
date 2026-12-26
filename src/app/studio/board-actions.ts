"use server";
import { randomBytes } from "node:crypto";
import { and, eq, lt } from "drizzle-orm";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db/client";
import { rooms } from "@/lib/db/schema";
import { allowRequest } from "@/lib/game/rate-limit";
import { initial, move, status, rack, strike, type Disc, type Chess } from "@/lib/studio/board";
import { z } from "zod";
const schema = z.object({
  game: z.enum(["football", "paddle"]),
  code: z
    .string()
    .regex(/^[A-F0-9]{12}$/)
    .optional(),
  description: z.string().max(16000).optional(),
  close: z.boolean().optional(),
});
export async function signal(raw: z.infer<typeof schema>) {
  const { id } = await requireUser(),
    { game, code, description, close } = schema.parse(raw);
  if (!allowRequest("connect:" + id, Date.now())) throw Error("Wait");
  const cutoff = new Date(Date.now() - 180000);
  return database().transaction(async (tx) => {
    if (!code && description) {
      const key = randomBytes(6).toString("hex").toUpperCase();
      await tx.delete(rooms).where(and(eq(rooms.mode, "peer"), lt(rooms.createdAt, cutoff)));
      await tx
        .insert(rooms)
        .values({ mode: "peer", code: key, level: 1, userId: id, tasks: [game, description] });
      return { code: key, sdp: "" };
    }
    if (!code) return null;
    const filter = and(eq(rooms.code, code), eq(rooms.mode, "peer"));
    const [r] = await tx.select().from(rooms).where(filter).for("update");
    if (!r || !Array.isArray(r.tasks) || r.tasks[0] !== game || r.createdAt < cutoff)
      return null;
    if (r.userId === id) {
      if (close) await tx.delete(rooms).where(filter);
      return { code, sdp: r.tasks[2] ?? "" };
    }
    if (r.opponent && r.opponent !== id) return null;
    if (description)
      await tx
        .update(rooms)
        .set({ opponent: id, tasks: [game, r.tasks[1], description] })
        .where(filter);
    return { code, sdp: r.tasks[1] };
  });
}

const boardRequest = z.object({
  game: z.enum(["chess", "carrom"]),
  code: z
    .string()
    .regex(/^[A-F0-9]{12}$/)
    .optional(),
  join: z.boolean().optional(),
  leave: z.boolean().optional(),
  move: z.tuple([z.int().min(0).max(2000), z.int(), z.int(), z.int()]).optional(),
});
type State = {
  game: "chess" | "carrom";
  position: Chess;
  coins: Disc[];
  turn: number;
  last?: number[];
  done: boolean;
};
export async function boardRoom(raw: z.infer<typeof boardRequest>) {
  const { id } = await requireUser(),
    { game, code, join, leave, move: step } = boardRequest.parse(raw);
  if (!allowRequest("table:" + id + ":" + (step ? "play" : "sync"), Date.now()))
    throw Error("Slow down");
  const cutoff = new Date(Date.now() - 3600000);
  return database().transaction(async (tx) => {
    if (!code) {
      const key = randomBytes(6).toString("hex").toUpperCase();
      const state: State = { game, position: initial, coins: rack(), turn: 0, done: false };
      await tx.delete(rooms).where(and(eq(rooms.mode, "table"), lt(rooms.createdAt, cutoff)));
      await tx.insert(rooms).values({
        code: key,
        mode: "table",
        userId: id,
        level: 1,
        tasks: [JSON.stringify(state)],
      });
      return { code: key, paired: false, last: undefined, done: false };
    }
    const filter = and(eq(rooms.code, code), eq(rooms.mode, "table"));
    const [r] = await tx.select().from(rooms).where(filter).for("update");
    if (!r || r.createdAt < cutoff || !Array.isArray(r.tasks)) return null;
    const state: State = JSON.parse(r.tasks[0]);
    if (state.game !== game) return null;
    if (join && !r.opponent && r.userId !== id) {
      await tx.update(rooms).set({ opponent: id }).where(filter);
      r.opponent = id;
    } else if (join || (r.userId !== id && r.opponent !== id)) return null;
    if (leave) {
      await tx.delete(rooms).where(filter);
      return null;
    }
    if (step && step[0] === state.turn) {
      const [n, i, j, k] = step;
      if (!r.opponent || state.done || n % 2 !== Number(r.userId !== id)) return null;
      if (game === "chess") {
        const position = move(state.position, i, j, "QRBN"[k]);
        if (!position || k < 0 || k > 3) return null;
        state.position = position;
        state.done = !["Playing", "Check"].includes(status(position));
      } else {
        if (i < 20 || i > 80 || Math.abs(j) > 75 || k < 10 || k > 100) return null;
        state.coins = strike(state.coins, n % 2, i, j, k).rest;
        state.done = !state.coins.length || n === 23;
      }
      state.last = step;
      state.turn++;
      await tx
        .update(rooms)
        .set({ tasks: [JSON.stringify(state)] })
        .where(filter);
    }
    return { code, paired: !!r.opponent, last: state.last, done: state.done };
  });
}
