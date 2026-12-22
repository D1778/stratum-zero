import type { playerQuestion } from "./check-answer";
import type { Question } from "./question";

export type Choice = Question["answer"];
export type Tokens = { content: string; color?: string }[][];
export type Round = {
  itemId: string;
  position: number;
  question: ReturnType<typeof playerQuestion>;
  servedAt: number;
  timeLimitMs: number;
  serverNow: number;
  lines?: Tokens;
  hintUsed: boolean;
  hasClue: boolean;
};
export type Stats = {
  sprintId: string;
  level: number;
  score: number;
  livesLeft: number;
  streak: number;
  correctCount: number;
  status: "active" | "completed" | "collapsed" | "abandoned";
};
export type Feedback = Stats & {
  correct: boolean;
  correctAnswer: Choice;
  submission: Choice | null;
  explanation: string;
  points: number;
  timedOut: boolean;
  sprintEnded: boolean;
  minigame?: { runId: string; gameKey: string; difficulty: string; seed: number; won: false };
};
export type State = Stats & { current: Round | null; feedback: Feedback | null };
export function choiceIndex(v?: Choice | null) {
  return !v ? -1 : "line" in v ? v.line - 1 : v.optionIndex;
}
