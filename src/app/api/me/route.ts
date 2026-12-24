import { getSession } from "@/lib/auth/session";
import { playerOverview, updateProfile } from "@/lib/db/queries/player";
import { historyPage, settings } from "@/lib/validation/player";

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}
export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return json({ error: "Sign in required." }, 401);
  const page = historyPage.safeParse(new URL(req.url).searchParams.get("page") ?? undefined);
  if (!page.success) return json({ error: "Invalid history page." }, 400);
  return json(await playerOverview(session.user.id, page.data));
}
export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) return json({ error: "Sign in required." }, 401);
  if (req.headers.get("origin") !== process.env.BETTER_AUTH_URL)
    return json({ error: "Invalid origin." }, 403);
  if (Number(req.headers.get("content-length")) > 4096)
    return json({ error: "Request too large." }, 413);
  const result = settings.safeParse(await req.json().catch(() => null));
  if (!result.success)
    return json({ error: "Check the display name, level and sound settings." }, 400);
  const profile = await updateProfile(session.user.id, result.data);
  return profile ? json({ profile }) : json({ error: "Player not found." }, 404);
}
