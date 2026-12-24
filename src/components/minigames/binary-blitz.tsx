"use client";

import { useEffect } from "react";
import { targets, settings } from "@/lib/game/minigame-rules";
import { Meter, useBoard, useClock, useEnd, type MiniGameProps } from "./shared";

export function BinaryBlitz({ seed, difficulty, onFinish }: MiniGameProps) {
  const { bits, round } = settings[difficulty],
    limit = round * 1000;
  const [board, save] = useBoard(() => {
    const start = Date.now();
    return { start, until: start + limit, index: 0, value: 0 };
  });
  const { start, until, index, value } = board;
  const target = targets(seed, difficulty)[index];
  const left = until - useClock(),
    end = useEnd(onFinish, start);
  useEffect(() => {
    if (left <= 0) end(false, index);
  }, [left, end, index]);
  function toggle(i: number) {
    const now = Date.now();
    if (now >= until) return end(false, index);
    const next = value ^ (1 << (bits - i - 1));
    if (next !== target) return save({ ...board, value: next });
    if (index === 2) return end(true, 3);
    save({ ...board, index: index + 1, until: now + limit, value: 0 });
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.repeat || e.altKey || e.metaKey || e.ctrlKey || !/^\d$/.test(e.key)) return;
      const i = Number(e.key) - 1;
      if (i >= 0 && i < bits) {
        e.preventDefault();
        toggle(i);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <>
      <Meter ms={left} max={limit}>
        <span>Round {index + 1} / 3</span>
      </Meter>
      <div className="binary-readout" aria-live="polite">
        <div>
          Target<strong>{target}</strong>
        </div>
        <div>
          Your total<strong>{value}</strong>
        </div>
      </div>
      <div className={"bit-grid bits-" + bits}>
        {Array.from({ length: bits }, (_, i) => {
          const weight = 1 << (bits - 1 - i),
            on = !!(value & weight);
          return (
            <button
              key={i}
              aria-label={"Bit " + (i + 1) + ", value " + weight}
              aria-pressed={on}
              onClick={() => toggle(i)}
            >
              <small>{weight}</small>
              <b>{Number(on)}</b>
              <kbd>{i + 1}</kbd>
            </button>
          );
        })}
      </div>
      <p className="mini-tip">Tap a bit or press 1–{bits} to toggle its value.</p>
    </>
  );
}
