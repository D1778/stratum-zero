import "server-only";
import { inArray, sql } from "drizzle-orm";
import { createHmac } from "node:crypto";
import { questionSchema, type Question } from "../../game/question";
import { database } from "../client";
import { questions } from "../schema";
type Row = typeof questions.$inferSelect;
type Tx = Parameters<Parameters<ReturnType<typeof database>["transaction"]>[0]>[0];

export function unpack(r: Row) {
  const {
    id,
    level,
    type,
    category,
    status,
    prompt,
    scenario,
    codeSource,
    codeLanguage,
    options,
    answer,
    explanation,
    hint,
    tags,
    asOf,
    expiresAt,
  } = r;
  return questionSchema.parse({
    id,
    level,
    type,
    category,
    status,
    prompt,
    scenario: scenario ?? undefined,
    code: codeSource ? { language: codeLanguage, source: codeSource } : undefined,
    options: options ?? undefined,
    answer,
    explanation,
    hint: hint ?? undefined,
    tags,
    asOf: asOf ?? undefined,
    expiresAt: expiresAt ?? undefined,
  });
}
export async function listQuestions() {
  const rows = await database().select().from(questions).orderBy(questions.level, questions.id);
  return rows.map(unpack);
}
export async function upsertQuestions(tx: Tx, pack: Question[]) {
  if (!pack.length) return;
  const rows = pack.map(({ code, ...q }) => ({
    ...q,
    codeSource: code?.source ?? null,
    codeLanguage: code?.language ?? null,
    options: q.options ?? null,
    scenario: q.scenario ?? null,
    hint: q.hint ?? null,
    asOf: q.asOf ?? null,
    expiresAt: q.expiresAt ?? null,
  }));
  const update = {
    level: sql`excluded.level`,
    type: sql`excluded.type`,
    category: sql`excluded.category`,
    status: sql`excluded.status`,
    prompt: sql`excluded.prompt`,
    scenario: sql`excluded.scenario`,
    codeLanguage: sql`excluded.code_language`,
    codeSource: sql`excluded.code_source`,
    options: sql`excluded.options`,
    answer: sql`excluded.answer`,
    explanation: sql`excluded.explanation`,
    hint: sql`excluded.hint`,
    tags: sql`excluded.tags`,
    asOf: sql`excluded.as_of`,
    expiresAt: sql`excluded.expires_at`,
    updatedAt: sql`now()`,
  };
  await tx
    .insert(questions)
    .values(rows)
    .onConflictDoUpdate({ target: questions.id, set: update });
}
export class Conflict extends Error {}
export async function reviewQuestions(
  pack: Question[],
  userId: string,
  action: "preview" | "apply" | "edit",
  token?: string,
  previous?: Question,
) {
  return database().transaction(async (tx) => {
    if (action !== "preview")
      await tx.execute(sql`lock table questions in share row exclusive mode`);
    const found = await tx
      .select()
      .from(questions)
      .where(
        inArray(
          questions.id,
          pack.map((q) => q.id),
        ),
      );
    const existing = new Map(found.map((r) => [r.id, unpack(r)]));
    const changes = pack.map((after) => {
      const before = existing.get(after.id);
      const fields = Object.keys(questionSchema.parse(after)) as (keyof Question)[];
      const keys = new Set([...fields, ...(Object.keys(before ?? {}) as (keyof Question)[])]);
      const changed = [...keys].filter(
        (k) => JSON.stringify(before?.[k]) !== JSON.stringify(after[k]),
      );
      return {
        id: after.id,
        kind: !before ? "new" : changed.length ? "update" : "unchanged",
        changed,
        before,
        after,
      };
    });
    if (
      action === "edit" &&
      (!previous ||
        !changes[0].before ||
        JSON.stringify(previous) !== JSON.stringify(changes[0].before))
    )
      throw new Conflict();
    const proof = createHmac("sha256", process.env.BETTER_AUTH_SECRET!)
      .update(JSON.stringify([userId, changes]))
      .digest("hex");
    if (action === "apply" && proof !== token) throw new Conflict();
    if (action !== "preview")
      await upsertQuestions(
        tx,
        changes.filter((c) => c.kind !== "unchanged").map((c) => c.after),
      );
    return { changes, token: proof };
  });
}
