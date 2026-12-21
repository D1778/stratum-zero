import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { findProfile, syncProfile } from "@/lib/db/queries/profiles";
import { readLevel, levels } from "@/lib/game/levels";
import { SignOut } from "@/components/auth/sign-out";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Play" };

export default async function Play() {
  const user = await requireUser();
  let profile = await findProfile(user.id);
  if (!profile) {
    await syncProfile(user, undefined);
    profile = await findProfile(user.id);
  }
  const level = readLevel(String(profile.selectedLevel)) ?? levels[0];
  return (
    <main className="access">
      <Card className="player-card" data-level={level.id}>
        <div className="art" aria-hidden="true">
          <span />
        </div>
        <div className="player-content">
          <span className="stratum-label">
            Level {level.id} · {level.difficulty}
          </span>
          <h1>{level.name}</h1>
          <p>
            Signed in as <strong>{profile.displayName}</strong>
          </p>
          <div className="player-actions">
            <Link className="button primary" href="/">
              <ArrowLeft aria-hidden="true" size={18} />
              Change level
            </Link>
            <SignOut />
          </div>
        </div>
      </Card>
    </main>
  );
}
