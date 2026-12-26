import { raceWin, type Variant } from "../../studio/match";
import { problems } from "../../studio/problems";
import { judge } from "../../studio/judge";
import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { and, eq, gt, lt, isNull, sql, like } from "drizzle-orm";
import { rooms, profiles } from "../schema";
import { database } from "../client";
import { trackCount } from "../../studio/common";
import {
  begin,
  capacity,
  snapshot,
  submit,
  tick,
  ttl,
  withdraw,
  type Format,
  type Match,
} from "../../studio/match";
type Action = {
  action: "match" | "private" | "join" | "check" | "answer" | "leave" | "begin";
  code?: string;
  sports?: boolean;
  variant?: Variant;
  text?: string;
  kind?: Format;
  index?: number;
  choice?: number;
};
type Room = typeof rooms.$inferSelect;
const expired = (r: Room, now: number) =>
  (r.endedAt ?? r.startedAt ?? r.createdAt).getTime() + ttl <= now;
function game(row: Room) {
  return row.mode.startsWith("live:") && !Array.isArray(row.tasks) ? row.tasks : null;
}
export async function battle(id: string, a: Action) {
  const db = database(),
    kind = a.kind ?? "quiz",
    create = a.action === "private" || a.action === "match";
  const byCode = eq(rooms.code, a.code ?? "");
  const variant = kind === "quiz" ? (a.variant ?? "classic") : "classic";
  let passed = false;
  if (a.action === "answer" && a.text) {
    const [record] = await db.select().from(rooms).where(byCode);
    const match = record && game(record);
    if (
      !match ||
      !match.players.some((p) => p.id === id && !p.left) ||
      !match.deadline ||
      match.finished ||
      Date.now() >= match.deadline
    )
      return null;
    if (match.variant === "typing")
      passed =
        a.text === snapshot(match, id, record.code, record.mode, Date.now())?.card?.prompt;
    else if (match.challenge) {
      const task = problems.find((p) => p.name === match.challenge?.name);
      if (task) passed = (await judge(task, a.text, "javascript", true)).verdict === "Accepted";
    }
  }
  // Regular polls do not acquire write locks or rewrite the room.
  if (a.action === "check") {
    const [r] = await db.select().from(rooms).where(byCode);
    const m = r && game(r),
      now = Date.now();
    if (!m || expired(r, now)) return null;
    if (!m.deadline || m.finished || now < m.deadline)
      return snapshot(m, id, r.code, r.mode, now);
  }
  return db.transaction(async (tx) => {
    let row: Room | undefined;
    const mode = "live:" + a.action + ":" + kind + ":" + variant;
    if (create) {
      await tx.execute(sql`select pg_advisory_xact_lock(204517)`);
      const cutoff = new Date(Date.now() - ttl);
      await tx
        .delete(rooms)
        .where(
          and(
            like(rooms.mode, "live:%"),
            lt(sql`coalesce(${rooms.endedAt},${rooms.startedAt},${rooms.createdAt})`, cutoff),
          ),
        );
      [row] = await tx
        .select()
        .from(rooms)
        .where(
          and(
            eq(rooms.mode, mode),
            gt(rooms.createdAt, cutoff),
            isNull(rooms.startedAt),
            isNull(rooms.endedAt),
            a.action === "private" ? eq(rooms.userId, id) : undefined,
          ),
        )
        .orderBy(rooms.createdAt)
        .limit(1)
        .for("update");
    } else [row] = await tx.select().from(rooms).where(byCode).for("update");
    const now = Date.now();
    if (row && expired(row, now)) return null;
    const player = async () => {
      const [profile] = await tx
        .select({ name: profiles.displayName })
        .from(profiles)
        .where(eq(profiles.userId, id));
      return { id, name: profile?.name ?? "Player", score: 0 };
    };
    if (!row) {
      if (!create) return null;
      const tasks: Match = {
        kind,
        variant,
        players: [await player()],
        round: 0,
        deadline: 0,
        questions:
          kind === "quiz"
            ? Array.from({ length: 5 }, (): [number, number] => [
                randomInt(trackCount),
                randomInt(50, 300),
              ])
            : [],
      };
      if (variant === "code" || variant === "debug") {
        const index = randomInt(variant === "debug" ? 2 : 8),
          task = problems[index];
        tasks.challenge = {
          name: task.name,
          prompt: task.prompt,
          starter:
            variant === "debug"
              ? index === 0
                ? "function solve(a){return a.reduce((x,y)=>x-y,0)}"
                : "function solve(a){return a.filter(x=>x<=0).length}"
              : "function solve(a){\n  return 0;\n}",
        };
      }
      const code = randomBytes(5).toString("hex").toUpperCase();
      await tx.insert(rooms).values({ code, userId: id, mode, level: 1, tasks });
      return snapshot(tasks, id, code, mode, now);
    }
    const m = game(row);
    if (
      !m ||
      (a.kind && m.kind !== kind) ||
      (a.action === "join" && !!a.sports !== (m.kind !== "quiz"))
    )
      return null;
    const condition = eq(rooms.code, row.code);
    const member = m.players.find((p) => p.id === id);
    if (!member) {
      if (
        !["match", "join"].includes(a.action) ||
        m.deadline ||
        m.finished ||
        m.players.length >= capacity(m.kind)
      )
        return null;
      m.players.push(await player());
      if (row.mode.startsWith("live:match:") || m.kind !== "quiz") begin(m, now, randomInt(2));
    } else if (member.left) return null;
    tick(m, now);
    if (a.action === "leave" && !m.finished) {
      if (!m.deadline) {
        if (row.userId === id) {
          await tx.delete(rooms).where(condition);
          return null;
        }
        m.players = m.players.filter((p) => p.id !== id);
      } else withdraw(m, id, now);
    }
    if (a.action === "begin" && row.userId === id) begin(m, now, randomInt(2));
    if (passed) raceWin(m, id, now);
    if (a.action === "answer" && a.index !== undefined && a.choice !== undefined)
      submit(m, id, a.index, a.choice, now);
    await tx
      .update(rooms)
      .set({
        tasks: m,
        startedAt: row.startedAt ?? (m.deadline ? new Date(now) : null),
        endedAt: m.finished ? new Date(m.finished) : null,
      })
      .where(condition);
    return a.action === "leave" ? null : snapshot(m, id, row.code, row.mode, now);
  });
}
