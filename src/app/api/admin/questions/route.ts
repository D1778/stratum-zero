import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { isAdmin } from "@/lib/auth/profile";
import { packSchema, questionSchema } from "@/lib/game/question";
import { Conflict, listQuestions, reviewQuestions } from "@/lib/db/queries/questions";
const edit = z
  .strictObject({ previous: questionSchema, question: questionSchema })
  .refine((v) => v.question.id === v.previous.id, "IDs cannot change");
const upload = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("preview"), pack: packSchema }),
  z.strictObject({
    action: z.literal("apply"),
    pack: packSchema,
    token: z.string().length(64),
  }),
]);
function fail(error: string, status: number) {
  return Response.json({ error }, { status });
}
async function handle(req: Request) {
  const session = await getSession();
  if (!session || !isAdmin(session.user, process.env.ADMIN_EMAILS))
    return fail("Admin access required.", 403);
  if (req.method === "GET")
    return Response.json(await listQuestions(), {
      headers: { "Cache-Control": "private, no-store" },
    });
  if (
    req.headers.get("origin") !== process.env.BETTER_AUTH_URL ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return fail("Use the admin page to make changes.", 403);
  if (Number(req.headers.get("content-length")) > 2000000)
    return fail("Use a file under 2 MB.", 413);
  const data: unknown = await req.json().catch(() => null);
  const result = req.method === "PATCH" ? edit.safeParse(data) : upload.safeParse(data);
  if (!result.success)
    return fail(
      result.error.issues
        .slice(0, 5)
        .map((i) => i.path.join(".") + " — " + i.message)
        .join("\n"),
      400,
    );
  const input = result.data;
  try {
    if ("question" in input) {
      await reviewQuestions(
        [input.question],
        session.user.id,
        "edit",
        undefined,
        input.previous,
      );
      return Response.json({ question: input.question });
    }
    const diff = await reviewQuestions(
      input.pack,
      session.user.id,
      input.action,
      "token" in input ? input.token : undefined,
    );
    return Response.json(input.action === "preview" ? diff : { saved: true });
  } catch (e) {
    if (e instanceof Conflict)
      return fail("The question bank changed. Refresh and review the changes again.", 409);
    return fail("Could not save changes. Check the database and try again.", 503);
  }
}
export { handle as GET, handle as POST, handle as PATCH };
