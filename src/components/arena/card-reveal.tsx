"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { Binary, BookOpen, Bug, Cpu, Globe, Terminal } from "lucide-react";
import type { Round } from "@/lib/game/sprint";

type Category = Round["question"]["category"];
const faces = {
  tech_gk: [Cpu, "Tech GK"],
  current_affairs: [Globe, "Current affairs"],
  concepts: [Binary, "Concepts"],
  output: [Terminal, "Predict the output"],
  debug: [Bug, "Debug"],
  case_study: [BookOpen, "Case study"],
} as const;

export function CategoryFace({ category }: { category: Category }) {
  const [Icon, title] = faces[category];
  return (
    <>
      <Icon aria-hidden="true" />
      {title}
    </>
  );
}

export function CardBack() {
  return (
    <span className="strata-back">
      <svg viewBox="0 0 108 154" aria-hidden="true">
        {Array.from({ length: 22 }, (_, i) => (
          <path
            key={i}
            transform={"translate(0 " + (i * 8 - 16) + ")"}
            d="M-8 20 Q20 -5 48 8 T116 -2"
          />
        ))}
      </svg>
      <b>0</b>
    </span>
  );
}

const positions = [-2, -1, 0, 1, 2];
const passOne = [1, 2, -2, -1, 0];
const passTwo = [0, -2, 1, 2, -1];
const easing = "cubic-bezier(.22,1,.36,1)";
const duration = 2000;

type Props = {
  category: Category;
  chip: RefObject<HTMLSpanElement | null>;
  panel: RefObject<HTMLElement | null>;
  finish: () => void;
};

export function CardReveal({ category, chip, panel, finish }: Props) {
  const deck = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const host = deck.current!;
    if (reduce.matches || !host.animate) {
      finish();
      return;
    }
    const animations: Animation[] = [];
    const gap = Math.min(94, innerWidth * 0.126);
    function slot(n: number) {
      return "translate(" + n * gap + "px," + n * n * 6 + "px) rotate(" + n * 9 + "deg)";
    }
    const box = chip.current!.getBoundingClientRect();
    const dx = box.left + box.width / 2 - innerWidth / 2;
    const dy = box.top + box.height / 2 - innerHeight / 2;
    const intoChip = "translate(" + dx + "px," + dy + "px) scale(" + box.height / 154 + ")";
    const chosen = "translate(0,0) rotate(0deg) scale(1.35)";

    host.querySelectorAll<HTMLElement>(".deal-card").forEach((card, i) => {
      const pick = i === 2;
      const frames = [
        { offset: 0, transform: slot(0), opacity: 1, easing },
        { offset: 0.15, transform: slot(positions[i]), easing },
        { offset: 0.275, transform: slot(passOne[i]), easing },
        { offset: 0.4, transform: slot(passTwo[i]), opacity: 1, easing },
        { offset: 0.55, transform: pick ? chosen : slot(passTwo[i]), opacity: pick ? 1 : 0 },
        { offset: 0.875, transform: chosen, opacity: pick ? 1 : 0, easing },
        { offset: 1, transform: intoChip, opacity: 0 },
      ];
      animations.push(card.animate(frames, { duration, fill: "both" }));
      if (pick) {
        // Overlap the last 150 ms of travel with the flip to fit the two-second budget.
        animations.push(
          card.firstElementChild!.animate(
            [{ transform: "rotateY(0deg)" }, { transform: "rotateY(180deg)" }],
            { delay: 950, duration: 450, easing: "ease-in-out", fill: "both" },
          ),
        );
      }
    });
    animations.push(
      panel.current!.animate([{ opacity: 0 }, { opacity: 1 }], {
        delay: 1750,
        duration: 250,
        fill: "both",
        easing,
      }),
    );
    const timer = window.setTimeout(finish, duration);
    function skip(event: KeyboardEvent) {
      if (event.code !== "Space" || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      finish();
    }
    reduce.addEventListener("change", finish);
    window.addEventListener("keydown", skip);
    window.addEventListener("resize", finish);
    return () => {
      clearTimeout(timer);
      animations.forEach((animation) => animation.cancel());
      reduce.removeEventListener("change", finish);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("resize", finish);
    };
  }, [chip, panel, finish]);

  return (
    <button
      type="button"
      ref={deck}
      className="deal"
      data-category={category}
      onClick={finish}
      aria-label="Skip card reveal"
    >
      {positions.map((i) => (
        <span key={i} className="deal-card" aria-hidden="true">
          <span className="turn-card">
            <CardBack />
            {i === 0 && (
              <span className="strata-face">
                <CategoryFace category={category} />
              </span>
            )}
          </span>
        </span>
      ))}
      <span className="deal-caption">Tap or press Space to skip</span>
    </button>
  );
}
