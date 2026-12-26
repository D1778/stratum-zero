import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { getAuth } from "@/lib/auth/server";
import { isAdmin } from "@/lib/auth/profile";

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/api/auth" || path.startsWith("/api/auth/")) return NextResponse.next();

  const api = path === "/api" || path.startsWith("/api/");
  const authPage = path === "/sign-in" || path === "/sign-up";
  const cookie = getSessionCookie(request);
  // These pages validate the session in requireUser before any private data is read.
  // Avoid a second database trip in the proxy. Keep auth, API and admin checks here.
  if (
    cookie &&
    !api &&
    !authPage &&
    /^\/(play|studio|profile|leaderboard|sprint)(\/|$)/.test(path)
  )
    return NextResponse.next();
  const session = cookie ? await getAuth().api.getSession({ headers: request.headers }) : null;
  if (authPage)
    return session ? NextResponse.redirect(new URL("/play", request.url)) : NextResponse.next();
  if (!session) {
    return api
      ? NextResponse.json({ error: "Sign in required." }, { status: 401 })
      : NextResponse.redirect(new URL("/sign-in", request.url));
  }
  if (/^\/(api\/)?admin(\/|$)/.test(path) && !isAdmin(session.user, process.env.ADMIN_EMAILS)) {
    return api
      ? NextResponse.json({ error: "Admin access required." }, { status: 403 })
      : NextResponse.redirect(new URL("/play", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/sign-in",
    "/sign-up",
    "/play/:path*",
    "/studio/:path*",
    "/profile/:path*",
    "/leaderboard/:path*",
    "/sprint/:path*",
    "/admin/:path*",
    "/api/:path*",
  ],
};
