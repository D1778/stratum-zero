import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { GameError, finishGame } from "@/lib/db/queries/sprints";
import { allowRequest } from "@/lib/game/rate-limit";
import { resultSchema } from "@/lib/game/minigame-rules";

function fail(error: string, status: number) {
  return Response.json({ error }, { status });
}
export async function POST(req: Request, context: { params: Promise<{ runId: string }> }) {
  const received = Date.now();
  try {
    if (req.headers.get("origin") !== process.env.BETTER_AUTH_URL)
      return fail("Invalid origin.", 403);
    const session = await getSession();
    if (!session) return fail("Please sign in again.", 401);
    const id = session.user.id;
    if (!allowRequest(id + "/minigame", received)) return fail("Too many requests.", 429);
    const runId = z.uuid().parse((await context.params).runId);
    const raw = await req.text();
    if (raw.length > 4096) return fail("Request too large.", 413);
    const result = z
      .union([resultSchema, z.strictObject({ skip: z.literal(true) })])
      .parse(JSON.parse(raw));
    return Response.json(await finishGame(id, runId, result, received), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    if (error instanceof GameError) return fail(error.message, error.status);
    if (error instanceof z.ZodError || error instanceof SyntaxError)
      return fail("Invalid mini-game result.", 400);
    return fail("Could not save the result. Try again.", 503);
  }
}
