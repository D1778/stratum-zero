"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { LEVEL_COOKIE, levels } from "@/lib/game/levels";

const levelInput = z.enum(levels.map((level) => String(level.id)));

export async function chooseLevel(formData: FormData) {
  const level = levelInput.safeParse(formData.get("level"));
  if (!level.success) redirect("/");

  const jar = await cookies();
  jar.set(LEVEL_COOKIE, level.data, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure: process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ?? false,
  });
  redirect("/sign-up");
}
