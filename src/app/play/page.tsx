import { requireUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/auth/profile";
import { findProfile, syncProfile } from "@/lib/db/queries/profiles";
import { activeSprint } from "@/lib/db/queries/sprints";
import { readLevel, levels } from "@/lib/game/levels";
import { Arena } from "@/components/arena/arena";
import { z } from "zod";
export const metadata = { title: "Play" };

export default async function Play({
  searchParams,
}: {
  searchParams: Promise<{ run?: string }>;
}) {
  const user = await requireUser();
  const [saved, active] = await Promise.all([findProfile(user.id), activeSprint(user.id)]);
  let profile = saved;
  if (!profile) {
    await syncProfile(user, undefined);
    profile = await findProfile(user.id);
  }
  const level = readLevel(String(profile.selectedLevel)) ?? levels[0];
  const run = z.uuid().safeParse((await searchParams).run);
  return (
    <Arena
      key={run.success ? run.data : String(level.id)}
      level={level}
      name={profile.displayName}
      admin={isAdmin(user, process.env.ADMIN_EMAILS)}
      sound={profile.soundEnabled}
      active={active}
      initialId={run.success ? run.data : active?.level === level.id ? active.sprintId : null}
    />
  );
}
