"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import Link from "next/link";
import { ChevronLeft, Hexagon, Volume2, VolumeX } from "lucide-react";
import { SignOut } from "../auth/sign-out";
import { PlayerNav } from "../player/nav";
import { levels, type Level } from "@/lib/game/levels";
import { INITIAL_LIVES, SPRINT_LENGTH, timeLimit } from "@/lib/game/rules";
import type { Stats } from "@/lib/game/sprint";

const timings = [
  ["mcq", "Multiple choice"],
  ["output_prediction", "Predict output"],
  ["debugging", "Debugging"],
  ["case_study", "Case study"],
] as const;
const spring = { stiffness: 150, damping: 15 };

function Descent({
  start,
  pressed,
  portal,
}: {
  start: () => void;
  pressed: boolean;
  portal: boolean;
}) {
  const anchor = useRef<HTMLDivElement>(null);
  const dx = useMotionValue(0),
    dy = useMotionValue(0);
  const x = useSpring(dx, spring),
    y = useSpring(dy, spring);
  const labelX = useTransform(x, (v) => (v * 6) / 14);
  const labelY = useTransform(y, (v) => (v * 6) / 14);

  useEffect(() => {
    if (pressed) return;
    const media = matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)");
    const reset = () => {
      dx.set(0);
      dy.set(0);
    };
    function move(event: PointerEvent) {
      if (!media.matches || event.pointerType === "touch") return reset();
      const element = anchor.current;
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const a = event.clientX - rect.left - rect.width / 2;
      const b = event.clientY - rect.top - rect.height / 2;
      const distance = Math.hypot(a, b);
      if (distance > 140) return reset();
      const strength = Math.min(0.22, 14 / Math.max(1, distance));
      dx.set(a * strength);
      dy.set(b * strength);
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("blur", reset);
    document.documentElement.addEventListener("pointerleave", reset);
    media.addEventListener("change", reset);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", reset);
      document.documentElement.removeEventListener("pointerleave", reset);
      media.removeEventListener("change", reset);
      reset();
    };
  }, [pressed, dx, dy]);

  function press() {
    if (pressed) return;
    const host = anchor.current!;
    const rect = host.getBoundingClientRect();
    host.style.setProperty("--to-x", (innerWidth - rect.width) / 2 - rect.left + "px");
    host.style.setProperty("--to-y", (innerHeight - rect.height) / 2 - rect.top + "px");
    start();
  }
  return (
    <div className="descent-anchor" ref={anchor}>
      <motion.div className="descent-magnet" style={{ x, y }}>
        <button
          className={"descent" + (portal ? " collapse-point" : "")}
          disabled={pressed}
          onClick={press}
        >
          <motion.span style={{ x: labelX, y: labelY }}>Begin Descent</motion.span>
        </button>
      </motion.div>
    </div>
  );
}

type Props = {
  name: string;
  admin: boolean;
  level: Level;
  active: Stats | null;
  select: (value: Level) => void;
  muted: boolean;
  toggleSound: () => void;
  pressed: boolean;
  portal: boolean;
  start: () => void;
  warning: ReactNode;
};

export function Launch({
  name,
  admin,
  level,
  active,
  select,
  muted,
  toggleSound,
  pressed,
  portal,
  start,
  warning,
}: Props) {
  return (
    <main className="launch" data-level={level.id} inert={pressed}>
      <div className="launch-account">
        <Link href="/">
          <ChevronLeft size={16} />
          Change level
        </Link>
        <span>
          Signed in as <strong>{name}</strong>
        </span>
        <button aria-label={muted ? "Enable sound" : "Mute sound"} onClick={toggleSound}>
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <SignOut />
      </div>
      <aside className="studio-invite">
        <Link href="/studio">Explore Studio ↗</Link>
        <Link href="/studio/code">Code Arena</Link>
        <Link href="/studio/battle">Quiz Battle</Link>
        <Link href="/studio/sports">1v1 Sports</Link>
        <Link href="/studio/courts">Courts</Link>
        <Link href="/studio/analytics">Analytics</Link>
      </aside>
      <div className="level-rail" role="group" aria-label="Choose difficulty">
        {levels.map((item) => (
          <button
            key={item.id}
            data-level={item.id}
            aria-pressed={item.id === level.id}
            onClick={() => select(item)}
          >
            <span>{item.numeral}</span>
            {item.name}
          </button>
        ))}
      </div>
      <section className="briefing" aria-live="polite" aria-atomic="true">
        <div className="art">
          <span key={level.id} aria-hidden="true" />
          <div>
            <p className="stratum-label">
              Level {level.id} · {level.difficulty}
            </p>
            <h1>{level.name}</h1>
          </div>
        </div>
        <div className="briefing-data">
          <h2>
            {SPRINT_LENGTH} questions <i>·</i> {INITIAL_LIVES} lives
          </h2>
          <dl>
            {timings.map(([type, title]) => (
              <div key={type}>
                <dt>{title}</dt>
                <dd>{timeLimit(level.id, type) / 1000}s</dd>
              </div>
            ))}
          </dl>
          <p>Badges by correct answers</p>
          <div className="badge-key">
            {["Bronze 5+", "Silver 7+", "Gold 9+"].map((label) => (
              <span key={label}>
                <Hexagon size={15} />
                {label}
              </span>
            ))}
          </div>
        </div>
      </section>
      {active && active.level !== level.id && (
        <p>Starting here ends your active sprint on {levels[active.level - 1].name}.</p>
      )}
      {warning}
      <p className="launch-tag">
        <span>Descend. Decode. Demonstrate.</span>
      </p>
      <Descent start={start} pressed={pressed} portal={portal} />
      <PlayerNav current="play" />
      {admin && (
        <Link className="manage-launch" href="/admin/questions">
          Manage questions
        </Link>
      )}
    </main>
  );
}
