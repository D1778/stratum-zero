"use client";

import { useRef } from "react";
import { CircleQuestionMark, CodeXml, Gamepad2, Medal, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const steps = [
  {
    icon: CodeXml,
    title: "Pick a stratum",
    text: "Sign up and take on 10 timed coding and tech questions. You start each sprint with 3 lives.",
  },
  {
    icon: Gamepad2,
    title: "Save a life",
    text: "Miss a question or run out of time? Play a mini-game to save your life, or lose one life and continue. Losing your last life ends the sprint.",
  },
  {
    icon: Medal,
    title: "Earn a badge",
    text: "Speed and streaks earn extra points. Finish with at least 5 correct answers for bronze, 7 for silver or 9 for gold.",
  },
];

export function HowToPlay() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button
        className="help-button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <CircleQuestionMark aria-hidden="true" size={17} strokeWidth={1.8} /> How to play
      </Button>
      <dialog ref={dialog} aria-labelledby="guide-title" className="guide">
        <div className="flex items-center justify-between">
          <h2 id="guide-title" className="text-2xl font-bold">
            How to play
          </h2>
          <Button
            aria-label="Close instructions"
            className="close-button"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} aria-hidden="true" />
          </Button>
        </div>
        <ol className="my-6 grid gap-6">
          {steps.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-start gap-4">
              <Icon size={22} className="mt-0.5 shrink-0 text-portal-cyan" aria-hidden="true" />
              <div>
                <h3 className="mb-1 font-bold">{title}</h3>
                <p className="text-sm leading-relaxed text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <Button className="primary w-full" onClick={() => dialog.current?.close()}>
          Got it
        </Button>
      </dialog>
    </>
  );
}
