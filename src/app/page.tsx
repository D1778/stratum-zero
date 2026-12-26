import { CodeXml, Heart, Timer } from "lucide-react";
import { getSession } from "@/lib/auth/session";
import Link from "next/link";
import { findProfile } from "@/lib/db/queries/profiles";
import { cookies } from "next/headers";
import { LevelPicker } from "@/components/level-picker";
import { LEVEL_COOKIE, readLevel } from "@/lib/game/levels";

export default async function Home() {
  const session = await getSession();
  const current = readLevel(
    session
      ? String((await findProfile(session.user.id))?.selectedLevel)
      : (await cookies()).get(LEVEL_COOKIE)?.value,
  );
  return (
    <main className="landing">
      <div className="hero v3-entry">
        <style>{`@media(prefers-reduced-motion:no-preference){.v3-entry{animation:v3-in .6s ease-out}.v3-entry h1 span{animation:v3-pulse 3s ease-in-out 2 alternate}@keyframes v3-in{from{opacity:0;transform:translateY(15px)}}@keyframes v3-pulse{to{text-shadow:0 0 30px #52ffcf77}}}`}</style>
        <h1>
          STRATUM <span>ZERO</span>
        </h1>
        <p>
          Descend<span>.</span> Decode<span>.</span> Demonstrate<span>.</span>
        </p>
      </div>
      <section className="picker" aria-labelledby="picker-title">
        <h2 className="section-title" id="picker-title">
          Choose your stratum
        </h2>
        <LevelPicker current={current?.id} />
      </section>
      <ul className="sprint-facts" aria-label="Sprint format">
        <li>
          <CodeXml aria-hidden="true" />
          10 questions
        </li>
        <li>
          <Heart aria-hidden="true" />3 lives
        </li>
        <li>
          <Timer aria-hidden="true" />
          Timed rounds
        </li>
      </ul>
      {session && (
        <aside className="studio-invite">
          <Link href="/studio">Explore Studio ↗</Link>
          <Link href="/studio/code">Code Arena</Link>
        </aside>
      )}
    </main>
  );
}
