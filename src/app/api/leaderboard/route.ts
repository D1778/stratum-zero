import { getSession } from "@/lib/auth/session";
import { standings } from "@/lib/db/queries/player";
import { filters } from "@/lib/validation/player";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Sign in required." }, { status: 401 });
  const result = filters.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!result.success)
    return Response.json({ error: "Choose a level and time range." }, { status: 400 });
  return Response.json(await standings(session.user.id, result.data), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
