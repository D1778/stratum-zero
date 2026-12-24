import { levels } from "./levels";
import type { Question } from "./question";

export const REVEAL_ALLOWANCE_MS = 2500,
  GRACE_MS = 2000,
  SPRINT_LENGTH = 10,
  INITIAL_LIVES = 3;
export const seconds = { mcq: 30, output_prediction: 45, debugging: 60, case_study: 90 };

export function timeLimit(level: number, type: Question["type"]) {
  return Math.round(seconds[type] * levels[level - 1].timeMultiplier) * 1000;
}

export function timing(servedAt: number, answeredAt: number, limitMs: number) {
  const elapsed = Math.max(0, answeredAt - servedAt - REVEAL_ALLOWANCE_MS);
  return {
    elapsed,
    remainingMs: Math.max(0, limitMs - elapsed),
    timedOut: elapsed > limitMs + GRACE_MS,
  };
}

export function outcome(position: number, lives: number, correct: boolean, redeemed: boolean) {
  const left = Math.max(0, lives - Number(!correct && !redeemed));
  const status = left === 0 ? "collapsed" : position === SPRINT_LENGTH ? "completed" : "active";
  return { lives: left, status } as const;
}
