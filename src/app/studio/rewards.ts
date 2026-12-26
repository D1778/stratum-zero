"use server";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db/client";
import { work, profiles } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { inventory, wallet } from "@/lib/studio/rewards";
export async function redeem(action: "claim" | "wear", slug: string) {
  const userId = (await requireUser()).id;
  return database().transaction(async (tx) => {
    const [profile] = await tx
      .select({ id: profiles.userId })
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .for("update");
    if (!profile) return false;
    const log = await tx
      .select({
        slug: work.slug,
        kind: work.kind,
        points: work.points,
        createdAt: work.createdAt,
      })
      .from(work)
      .where(eq(work.userId, userId));
    const w = wallet(log, new Date());
    if (action === "claim") {
      const m = w.missions.find((m) => m.id === slug);
      if (!m || m.claimed || m.value < m.goal) return false;
      await tx.insert(work).values({ userId, kind: "mission", slug });
    } else {
      const i = inventory.findIndex((_, i) => String(i) === slug);
      if (action !== "wear" || i < 0) return false;
      if (!w.owned.includes(i)) {
        if (w.credits < inventory[i].cost) return false;
        await tx.insert(work).values({ userId, kind: "cosmetic", slug });
      }
      await tx.delete(work).where(and(eq(work.userId, userId), eq(work.kind, "wear")));
      await tx.insert(work).values({ userId, kind: "wear", slug });
    }
    return true;
  });
}
