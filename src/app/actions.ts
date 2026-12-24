"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { saveSound, syncProfile } from "@/lib/db/queries/profiles";
import { LEVEL_COOKIE, levels } from "@/lib/game/levels";

const levelInput = z.enum(levels.map((level) => String(level.id)));

export async function chooseLevel(formData: FormData) {
  const level = levelInput.safeParse(formData.get("level"));
  if (!level.success) redirect("/");

  const jar = await cookies();
  const session = await getSession();
  if (session) {
    await syncProfile(session.user, level.data);
    jar.delete(LEVEL_COOKIE);
    redirect("/play");
  }
  jar.set(LEVEL_COOKIE, level.data, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure: process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ?? false,
  });
  redirect("/sign-up");
}

export async function setSoundPreference(enabled: boolean) {
  const session = await getSession();
  if (!session || typeof enabled !== "boolean") return false;
  await saveSound(session.user.id, enabled);
  return true;
}
