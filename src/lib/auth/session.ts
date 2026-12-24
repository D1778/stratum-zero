import "server-only";
import { getSessionCookie } from "better-auth/cookies";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "./server";
export const getSession = cache(async () => {
  const incoming = await headers();
  if (!getSessionCookie(incoming)) return null;
  return getAuth().api.getSession({ headers: incoming });
});

export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  return session.user;
}
