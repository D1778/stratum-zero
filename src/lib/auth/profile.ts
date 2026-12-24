import { readLevel } from "../game/levels";
export type Identity = { id: string; name: string };

export function profileSelection(user: Identity, cookie: unknown) {
  const level = readLevel(cookie);
  return {
    initial: { userId: user.id, displayName: user.name, selectedLevel: level?.id ?? 1 },
    change: level ? { selectedLevel: level.id } : null,
  };
}

// An unverified email typed into the password form cannot grant admin rights.
export function isAdmin(
  user: { email: string; emailVerified: boolean },
  adminEmails: string | undefined,
) {
  return (
    user.emailVerified &&
    !!adminEmails
      ?.split(",")
      .some(
        (email) =>
          email.trim().toLowerCase() === user.email.trim().toLowerCase() && email.trim() !== "",
      )
  );
}
