"use client";

import { useEffect, useMemo } from "react";
import { useReducedMotion } from "motion/react";
import { settings } from "@/lib/game/minigame-rules";
import { bugStream } from "@/lib/game/bug-lines";
import { Meter, useBoard, useClock, useEnd, type MiniGameProps } from "./shared";
const duration = 45000,
  spacing = 64,
  height = 320;
export function BugSmash({ difficulty, seed, onFinish }: MiniGameProps) {
  const { speed, hits: goal } = settings[difficulty];
  const rows = useMemo(() => bugStream(seed), [seed]);
  const [board, save] = useBoard(() => ({ start: Date.now(), tapped: [] as number[] }));
  const { start, tapped } = board;
  const end = useEnd(onFinish, start),
    reduce = useReducedMotion();
  const now = useClock(40);
  const elapsed = Math.max(0, now - start),
    left = duration - elapsed;
  const travel = (elapsed * speed) / 1000;
  const hits = tapped.filter((i) => rows[i].bug).length;
  const wrong = tapped.length - hits;
  // Rows are fully available until their bottom edge crosses the top.
  const passed = Math.floor(travel / spacing);
  const missed = rows
    .slice(0, passed)
    .filter((row, i) => row.bug && !tapped.includes(i)).length;
  const over = missed >= 3 || wrong >= 3 || left <= 0;
  useEffect(() => {
    if (over) end(false, hits);
  }, [end, hits, over]);
  const visible = rows.slice(passed, passed + 6);
  function hit(i: number) {
    if (over || tapped.includes(i) || Date.now() >= start + duration) return;
    if (rows[i].bug && hits + 1 === goal) return end(true, goal);
    if (!rows[i].bug && wrong === 2) return end(false, hits);
    save({ ...board, tapped: [...tapped, i] });
  }
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        !/^([1-6])$/.test(event.key)
      )
        return;
      const i = visible.findIndex((_, j) => ((j + passed) % 6) + 1 === Number(event.key));
      const y = spacing * i - (reduce ? 0 : travel % spacing);
      if (i >= 0 && y < height - 10 && y > -spacing + 10) {
        event.preventDefault();
        hit(i + passed);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <>
      <Meter ms={left} max={duration}>
        <span>
          Hits {hits}/{goal}
        </span>
        <span>Wrong {wrong}/3</span>
        <span>Missed {Math.min(missed, 3)}/3</span>
      </Meter>
      <div className="bug-feed">
        {visible.map((row, j) => {
          const i = j + passed,
            y = spacing * j - (reduce ? 0 : travel % spacing);
          const done = tapped.includes(i);
          return (
            <button
              key={i}
              style={{ transform: "translateY(" + y + "px)" }}
              disabled={done || y >= height - 10 || y <= -spacing + 10}
              onClick={() => hit(i)}
              className={done ? (row.bug ? "caught" : "false-hit") : ""}
            >
              <kbd>{done ? (row.bug ? "✓" : "×") : (i % 6) + 1}</kbd>
              <code>{row.text}</code>
              <small>{row.lang}</small>
            </button>
          );
        })}
      </div>
      <p className="mini-tip">
        Tap a broken line or press its number. Three misses or three wrong taps end the run.
      </p>
    </>
  );
}
