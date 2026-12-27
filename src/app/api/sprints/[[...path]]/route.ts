import { restartInput } from "@/lib/game/restart";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { allowRequest } from "@/lib/game/rate-limit";
import { submissionSchema } from "@/lib/game/question";
import {
  answer,
  clue,
  GameError,
  next,
  resume,
  start,
  summary,
} from "@/lib/db/queries/sprints";

const pathSchema = z.union([
  z.tuple([]),
  z.tuple([z.uuid()]),
  z.tuple([z.uuid(), z.enum(["next", "answer", "hint", "summary"])]),
]);
const item = z.strictObject({ itemId: z.uuid() });
const attempt = item.extend({ submission: submissionSchema.nullable() });
const launch = z.strictObject({
  restart: restartInput.optional(),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});
type Context = { params: Promise<{ path?: string[] }> };

function fail(error: string, status: number) {
  return Response.json({ error }, { status });
}
async function handle(req: Request, context: Context) {
  const received = Date.now();
  try {
    const session = await getSession();
    if (!session) return fail("Please sign in again.", 401);
    const user = session.user.id;
    const [id, action] = pathSchema.parse((await context.params).path ?? []);
    const json = (data: unknown) =>
      Response.json(data, { headers: { "Cache-Control": "private, no-store" } });
    if (req.method === "GET") {
      if (id && !action) return json(await resume(user, id));
      if (id && action === "summary") return json(await summary(user, id));
      return fail("Unknown request.", 404);
    }
    if (req.headers.get("origin") !== process.env.BETTER_AUTH_URL)
      return fail("Invalid origin.", 403);
    if (Number(req.headers.get("content-length")) > 4096)
      return fail("Request too large.", 413);
    if (!id) {
      const { level, restart } = launch.parse(await req.json());
      return json(await start(user, level, restart));
    }
    if (!action || action === "summary") return fail("Unknown request.", 404);
    if (!allowRequest(user + "/" + action, received))
      return fail("Slow down and try again in a few seconds.", 429);
    if (action === "next") {
      const body = await req.text();
      if (body) z.strictObject({}).parse(JSON.parse(body));
      return json(await next(user, id));
    }
    if (action === "hint") {
      const { itemId } = item.parse(await req.json());
      return json(await clue(user, id, itemId));
    }
    const { itemId, submission } = attempt.parse(await req.json());
    return json(await answer(user, id, itemId, submission, received));
  } catch (e) {
    if (e instanceof GameError) return fail(e.message, e.status);
    if (e instanceof z.ZodError || e instanceof SyntaxError)
      return fail("Invalid sprint request.", 400);
    return fail("Connection interrupted. Reload to resume your sprint.", 503);
  }
}
export { handle as GET, handle as POST };
