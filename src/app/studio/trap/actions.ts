"use server";
import { randomInt, randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db/client";
import { profiles, work } from "@/lib/db/schema";
import { command, trapState, createTrap, advance, view } from "@/lib/game/trap";
const kind = "escape",
  slug = "vault";
const mine = (id: string) => and(eq(work.userId, id), eq(work.kind, kind), eq(work.slug, slug));
export async function savedRoom() {
  const { id } = await requireUser();
  const [row] = await database().select({ data: work.data }).from(work).where(mine(id));
  return row ? view(trapState.parse(row.data), Date.now()) : null;
}
export async function playTrap(input: unknown) {
  const m = command.parse(input);
  const { id: userId } = await requireUser();
  return database().transaction(async (tx) => {
    const [profile] = await tx
      .select({ id: profiles.userId })
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .for("update");
    if (!profile) throw Error("Profile unavailable");
    const [row] = await tx.select({ data: work.data }).from(work).where(mine(userId));
    const old = row ? trapState.parse(row.data) : null;
    const now = Date.now();
    const canStart =
      m.kind === "start" &&
      m.id === (old?.id ?? null) &&
      (!old || old.finished !== null || old.until <= now);
    const data = canStart
      ? createTrap(randomUUID(), randomInt(1000), now)
      : old && advance(old, m, now);
    if (!data) return null;
    if (data !== old)
      await tx
        .insert(work)
        .values({ userId, kind, slug, data })
        .onConflictDoUpdate({ target: [work.userId, work.kind, work.slug], set: { data } });
    return view(data, now);
  });
}
