"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import type { GameResult, MiniGameDifficulty } from "@/lib/game/minigame-rules";

export interface MiniGameProps {
  difficulty: MiniGameDifficulty;
  seed: number;
  onFinish: (r: GameResult) => void;
}

export const RunKey = createContext("");

// A refresh restores the same local board. The server's outer deadline is independent.
export function useBoard<T>(initial: () => T) {
  const key = useContext(RunKey) + ":board";
  const [state, setState] = useState<T>(() => {
    try {
      const saved = sessionStorage.getItem(key);
      if (saved) return JSON.parse(saved) as T;
    } catch {}
    return initial();
  });
  const save = useCallback(
    (value: T) => {
      try {
        sessionStorage.setItem(key, JSON.stringify(value));
      } catch {}
      setState(value);
    },
    [key],
  );
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }, [key, state]);
  return [state, save] as const;
}

export function useClock(interval = 100) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(id);
  }, [interval]);
  return now;
}

export function useEnd(onFinish: MiniGameProps["onFinish"], start: number) {
  const sent = useRef(false);
  return useCallback(
    (won: boolean, score: number) => {
      if (sent.current) return;
      sent.current = true;
      onFinish({ won, score, durationMs: Math.max(0, Date.now() - start) });
    },
    [onFinish, start],
  );
}

export function Meter({ ms, max, children }: { ms: number; max: number; children: ReactNode }) {
  return (
    <div className="mini-meter">
      <div>
        {children}
        <strong role="timer">{Math.max(0, Math.ceil(ms / 1000))}s</strong>
      </div>
      <div className="mini-track">
        <span style={{ transform: "scaleX(" + Math.max(0, Math.min(1, ms / max)) + ")" }} />
      </div>
    </div>
  );
}
