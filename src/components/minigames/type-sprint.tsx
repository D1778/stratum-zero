"use client";

import { useRef, useEffect } from "react";
import { settings, snippet, normalized } from "@/lib/game/minigame-rules";
import { Meter, useClock, useBoard, useEnd, type MiniGameProps } from "./shared";

export function TypeSprint({ difficulty, seed, onFinish }: MiniGameProps) {
  const target = snippet(seed, difficulty),
    limit = settings[difficulty].seconds * 1000;
  const [board, save] = useBoard(() => ({ text: "", start: Date.now() }));
  const ref = useRef<HTMLTextAreaElement>(null);
  const end = useEnd(onFinish, board.start),
    now = useClock();
  const typed = normalized(board.text),
    left = limit - (now - board.start);
  const matches = Array.from(target).filter((c, i) => typed[i] === c).length;
  useEffect(() => {
    if (left <= 0) end(false, Math.min(target.length - 1, matches));
  }, [left, end, matches, target.length]);
  useEffect(() => {
    const input = ref.current!;
    const viewport = window.visualViewport;
    function align() {
      input.closest(".type-field")?.scrollIntoView({ block: "center", behavior: "instant" });
    }
    input.focus({ preventScroll: true });
    align();
    viewport?.addEventListener("resize", align);
    return () => viewport?.removeEventListener("resize", align);
  }, []);
  function change(text: string) {
    if (left <= 0) return end(false, Math.min(matches, target.length - 1));
    if (normalized(text) === target) return end(true, target.length);
    save({ ...board, text });
  }
  // Use the raw input for the caret so a partially typed indent stays visible.
  const view = board.text.replace(/ +\n/g, "\n");
  return (
    <>
      <Meter ms={left} max={limit}>
        <span>
          {matches} / {target.length} matched
        </span>
      </Meter>
      <label className="type-field" onClick={() => ref.current?.focus()}>
        <span className="type-label">Copy this snippet</span>
        <code aria-label={target}>
          {Array.from(target).map((c, i) => (
            <span
              key={i}
              aria-hidden="true"
              className={
                i === view.length
                  ? "typing"
                  : i >= view.length
                    ? ""
                    : view[i] === c
                      ? "matched"
                      : "typo"
              }
            >
              {c === "\n" ? "↵\n" : c}
            </span>
          ))}
        </code>
        <span className="typed-line">{board.text || "Tap here to type"}</span>
        <textarea
          ref={ref}
          aria-label="Type the snippet"
          value={board.text}
          maxLength={150}
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          onPaste={(e) => e.preventDefault()}
          onDrop={(e) => e.preventDefault()}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      <p className="mini-tip">Match case and spaces. Use Enter for a new line.</p>
    </>
  );
}
