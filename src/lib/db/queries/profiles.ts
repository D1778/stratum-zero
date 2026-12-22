import "server-only";
import { eq } from "drizzle-orm";
import { profileSelection, type Identity } from "../../auth/profile";
import { database } from "../client";
import { profiles } from "../schema";

export async function syncProfile(user: Identity, cookie: unknown) {
  const { initial, change } = profileSelection(user, cookie);
  await database().transaction(async (tx) => {
    const insert = tx.insert(profiles).values(initial);
    if (change) {
      await insert.onConflictDoUpdate({ target: profiles.userId, set: change });
    } else {
      await insert.onConflictDoNothing({ target: profiles.userId });
    }
  });
}

export async function findProfile(userId: string) {
  const [profile] = await database()
    .select()
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);
  return profile;
}

export async function saveSound(userId: string, soundEnabled: boolean) {
  await database().transaction(async (tx) => {
    await tx.update(profiles).set({ soundEnabled }).where(eq(profiles.userId, userId));
  });
}
