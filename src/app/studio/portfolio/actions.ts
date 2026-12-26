"use server";
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db/client";
import { work } from "@/lib/db/schema";
import { kind } from "@/lib/db/queries/portfolio";
import { portfolio, handle } from "@/lib/portfolio";
export async function savePortfolio(mode: unknown, input: unknown) {
  const userId = (await requireUser()).id;
  const action = z.enum(["save", "publish", "private"]).parse(mode);
  const draft = portfolio.safeParse(input);
  if (action !== "private" && !draft.success)
    return {
      error:
        "Check " +
        draft.error.issues[0].path.join(" / ") +
        ". Use HTTPS links and give each project a title.",
    };
  if (action === "publish" && !handle.safeParse(draft.data?.handle).success)
    return {
      error: "Use 3–30 lowercase letters, numbers or hyphens. Start with a letter or number.",
    };
  return database().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(938711421)`);
    const mine = and(eq(work.kind, kind), eq(work.userId, userId));
    const [old] = await tx.select().from(work).where(mine);
    const slug =
      action === "publish" ? draft.data!.handle : action === "private" ? "" : old?.slug || "";
    if (slug && slug !== old?.slug) {
      const [taken] = await tx
        .select({ id: work.userId })
        .from(work)
        .where(and(eq(work.kind, kind), eq(work.slug, slug)));
      if (taken) return { error: "That handle is taken. Try another." };
    }
    const data = {
      draft: action === "private" ? old?.data.draft : draft.data,
      live: action === "publish" ? draft.data : action === "private" ? null : old?.data.live,
    };
    if (old) await tx.update(work).set({ slug, data }).where(mine);
    else if (action !== "private") await tx.insert(work).values({ kind, userId, slug, data });
    return { slug };
  });
}
