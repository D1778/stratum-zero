import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { isAdmin } from "@/lib/auth/profile";
import { allowRequest } from "@/lib/game/rate-limit";
import { accept, award, erase, mark, publish } from "@/lib/db/queries/studio";
import { battle } from "@/lib/db/queries/battle";
import { input, language, source, trackCount } from "@/lib/studio/common";
import { judge, remoteEnabled } from "@/lib/studio/judge";
import { problems } from "@/lib/studio/problems";
import { drill } from "@/lib/studio/drills";
const slug = z.string().regex(/^p[0-9]{1,3}$/);
const body = z
  .string()
  .trim()
  .min(1)
  .max(2000)
  .refine((s) => !s.includes("\0"));
const choice = z.int().min(0).max(3);
const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.enum(["run", "submit"]),
    slug,
    source,
    language,
    input: input.optional(),
  }),
  z.object({ action: z.literal("hint"), slug }),
  z.object({ action: z.literal("bookmark"), slug, on: z.boolean() }),
  z.object({
    action: z.literal("drill"),
    id: z
      .int()
      .min(0)
      .max(trackCount - 1),
    choice: choice.optional(),
  }),
  z.object({
    action: z.enum(["match", "private", "join", "answer", "check", "leave"]),
    code: z
      .string()
      .regex(/^[A-F0-9]{10}$/)
      .optional(),
    index: z.int().min(0).max(4).optional(),
    choice: choice.optional(),
  }),
  z.object({
    action: z.literal("post"),
    topic: z.enum(["General", "Algorithms", "Careers", "Study groups", "Showcase"]),
    body,
    parent: z.uuid().optional(),
  }),
  z.object({ action: z.enum(["vote", "report"]), slug: z.uuid(), on: z.boolean() }),
  z.object({
    action: z.literal("follow"),
    slug: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/),
    on: z.boolean(),
  }),
  z.object({ action: z.literal("remove"), slug: z.uuid() }),
  z.object({ action: z.literal("note"), slug: z.string().regex(/^q[0-9]{1,3}$/), body }),
  z.object({ action: z.literal("coach"), body }),
]);
const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const fail = (error: string, status = 400) => reply({ error }, status);
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (
    !origin ||
    origin !== (process.env.BETTER_AUTH_URL || new URL(request.url).origin).replace(/\/$/, "")
  )
    return fail("Open Studio on your sign-in domain.", 403);
  const session = await getSession();
  if (!session) return fail("Sign in to continue.", 401);
  const id = session.user.id;
  if (Number(request.headers.get("content-length")) > 110000)
    return fail("Input too large.", 413);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Check your input and try again.");
  const a = parsed.data;
  if (!allowRequest("studio:" + id + ":" + a.action, Date.now()))
    return fail("Take a short break, then try again.", 429);
  try {
    switch (a.action) {
      case "hint":
      case "run":
      case "submit":
      case "bookmark": {
        const task = problems.find((p) => p.slug === a.slug);
        if (!task) return fail("Unknown challenge.", 404);
        if (a.action === "hint") return reply({ hint: task.hint });
        if (a.action === "bookmark")
          return reply({ ok: await mark(id, "bookmark", a.slug, a.on) });
        if (a.language !== "javascript" && !remoteEnabled())
          return fail("This language requires an external judge.", 503);
        const submitting = a.action === "submit";
        const result = await judge(task, a.source, a.language, submitting, a.input);
        const points = submitting ? await accept(id, task, a.language, a.source, result) : 0;
        return reply({ ...result, points });
      }
      case "drill": {
        const { card, answer, why } = drill(a.id);
        if (a.choice === undefined) return reply(card);
        const correct = answer === card.choices[a.choice];
        return reply({ correct, answer, why, points: correct ? await award(id, a.id) : 0 });
      }
      case "match":
      case "join":
      case "private":
      case "check":
      case "answer":
      case "leave": {
        const result = await battle(id, a);
        return result
          ? reply(result)
          : a.action === "leave"
            ? reply({ ok: true })
            : fail("Room unavailable or expired.", 404);
      }
      case "note":
        return reply({ ok: await mark(id, "note", a.slug, true, a.body) });
      case "post":
        return (await publish(id, a.topic, a.body, a.parent))
          ? reply({ ok: true })
          : fail("Thread unavailable.");
      case "remove":
        return (await erase(a.slug, id, isAdmin(session.user, process.env.ADMIN_EMAILS)))
          ? reply({ ok: true })
          : fail("Cannot remove this post.", 403);
      case "vote":
      case "report":
      case "follow":
        return (await mark(id, a.action, a.slug, a.on))
          ? reply({ ok: true })
          : fail("Item unavailable.");
      case "coach": {
        if (!process.env.OPENAI_API_KEY) return fail("Live coaching is disabled.", 503);
        const r = await fetch("https://api.openai.com/v1/responses", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + process.env.OPENAI_API_KEY,
          },
          signal: AbortSignal.timeout(25000),
          body: JSON.stringify({
            model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
            store: false,
            max_output_tokens: 600,
            instructions:
              "You are a concise programming tutor. Help the learner reason about their question. Give one worked miniature example, one hint and one follow-up exercise.",
            input: a.body,
          }),
        });
        if (!r.ok) return fail("Coach unavailable.", 503);
        const data = await r.json();
        const answer = data.output
          ?.flatMap(
            (item: { content?: { text?: string }[] }) => item.content?.map((v) => v.text) || [],
          )
          .join("\n");
        return answer ? reply({ answer }) : fail("Please try a shorter question.", 503);
      }
    }
  } catch {
    return fail("Could not complete this request. Try again shortly.", 503);
  }
}
