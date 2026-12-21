import { CodeXml, Heart, Timer } from "lucide-react";
import { cookies } from "next/headers";
import { LevelPicker } from "@/components/level-picker";
import { LEVEL_COOKIE, readLevel } from "@/lib/game/levels";

export default async function Home() {
  const current = readLevel((await cookies()).get(LEVEL_COOKIE)?.value);
  return (
    <main className="landing">
      <div className="hero">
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
    </main>
  );
}
