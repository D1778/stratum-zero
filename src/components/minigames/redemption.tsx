"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { ChevronsRight, Shield, TimerReset } from "lucide-react";
import {
  gameKeys,
  MIN_DURATION,
  RUN_WINDOW,
  winningScore,
  type GameResult,
  type GameRun,
} from "@/lib/game/minigame-rules";
import { registry } from "./registry";
import { RunKey, useClock } from "./shared";

declare global {
  interface Window {
    __sz?: { forceWin: () => void; forceLose: () => void };
  }
}

function useRunClock(run: GameRun) {
  const [origin] = useState(() => Date.now() - (run.serverNow - run.startedAt));
  const now = useClock(200);
  return { origin, remaining: Math.max(0, RUN_WINDOW - (now - origin)) };
}

export function Expiry({ run, onExpire }: { run: GameRun; onExpire: () => void }) {
  const { remaining } = useRunClock(run);
  const sent = useRef(false);
  useEffect(() => {
    if (remaining === 0 && !sent.current) {
      sent.current = true;
      onExpire();
    }
  }, [remaining, onExpire]);
  return <small>Redeem within {Math.ceil(remaining / 1000)}s or lose one life.</small>;
}

function Reel({ run }: { run: GameRun }) {
  const reduce = useReducedMotion();
  const last = gameKeys.indexOf(run.gameKey);
  return (
    <div className="reel" aria-hidden="true">
      <div className="reel-strip">
        {Array.from({ length: reduce ? 1 : 13 }, (_, i) => {
          const entry = registry[gameKeys[(last + i) % 3]],
            Icon = entry.icon;
          return (
            <div key={i}>
              <Icon />
              {entry.name}
            </div>
          );
        })}
      </div>
    </div>
  );
}

type Props = {
  run: GameRun;
  origin: number;
  save: (result: GameResult) => void;
  expire: () => void;
  busy: boolean;
  error: string;
};

export function Redemption({ run, origin, save, expire, busy, error }: Props) {
  const key = "sz:" + run.runId;
  const [stage, setStage] = useState<"spin" | "ready" | "play" | "saving">(() => {
    try {
      return sessionStorage.getItem(key + ":board") ? "play" : "spin";
    } catch {
      return "spin";
    }
  });
  const [count, setCount] = useState(3);
  const [pending, setPending] = useState<GameResult | null>(null);
  const outcome = useRef<GameResult | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const now = useClock(200),
    left = Math.max(0, RUN_WINDOW - (now - origin));
  const { component: Game, icon: Icon, name, rules } = registry[run.gameKey];
  const reduce = useReducedMotion();
  useEffect(() => {
    window.scrollTo(0, 0);
    if (stage !== "play") heading.current?.focus({ preventScroll: true });
    if (stage === "spin") {
      const timer = setTimeout(() => setStage("ready"), reduce ? 0 : 1200);
      return () => clearTimeout(timer);
    }
    if (stage === "ready") {
      const timers = [
        setTimeout(() => setCount(2), 1000),
        setTimeout(() => setCount(1), 2000),
        setTimeout(() => setStage("play"), 3000),
      ];
      return () => timers.forEach(clearTimeout);
    }
  }, [stage, reduce]);
  const sent = useRef(false);
  const finish = useCallback((result: GameResult) => {
    if (outcome.current) return;
    outcome.current = result;
    setStage("saving");
    setPending(result);
  }, []);
  useEffect(() => {
    if (sent.current || busy) return;
    if (left <= 0) {
      sent.current = true;
      expire();
      return;
    }
    // Duration covers the full run, starting with the wrong answer on the server.
    if (pending && now - origin >= MIN_DURATION) {
      sent.current = true;
      save({ ...pending, durationMs: Math.floor(now - origin) });
    }
  }, [pending, now, origin, left, busy, expire, save]);

  useEffect(() => {
    if (
      process.env.NODE_ENV === "production" ||
      stage !== "play" ||
      new URLSearchParams(location.search).get("sz_test") !== "1"
    )
      return;
    window.__sz = {
      forceWin: () =>
        finish({
          won: true,
          score: winningScore(run.gameKey, run.difficulty, run.seed),
          durationMs: Date.now() - origin,
        }),
      forceLose: () => finish({ won: false, score: 0, durationMs: Date.now() - origin }),
    };
    return () => {
      delete window.__sz;
    };
  }, [finish, origin, run, stage]);

  return (
    <main className="redemption" data-game={run.gameKey} data-stage={stage}>
      <header className="mini-heading">
        <span>
          <Shield size={16} />
          Life redemption
        </span>
        <span title="Time before this run expires">
          <TimerReset size={16} />
          {Math.ceil(left / 1000)}s
        </span>
      </header>
      <section className="mini-panel">
        <div className="mini-title">
          <span className="mini-emblem">{stage === "spin" ? <Shield /> : <Icon />}</span>
          <h1 tabIndex={-1} ref={heading}>
            {stage === "spin" ? "Choosing your game" : name}
          </h1>
          {stage !== "spin" && (
            <span className={"mini-difficulty " + run.difficulty}>{run.difficulty}</span>
          )}
        </div>
        {(stage === "spin" || stage === "ready") && (
          <div className="mini-intro">
            <Reel run={run} />
            <p>{stage === "spin" ? "Win to keep your life and earn bonus points." : rules}</p>
            <div className="ready-row">
              <strong aria-live="polite">{stage === "spin" ? "…" : count}</strong>
              <button className="button primary" onClick={() => setStage("play")}>
                Start <ChevronsRight size={18} />
              </button>
            </div>
          </div>
        )}
        {stage === "play" && left > 0 && (
          <RunKey.Provider value={key}>
            <Game seed={run.seed} difficulty={run.difficulty} onFinish={finish} />
          </RunKey.Provider>
        )}
        {stage === "saving" && !error && (
          <p className="saving" role="status">
            Saving result…
          </p>
        )}
        {error && (
          <div role="alert" className="game-error">
            {error}{" "}
            {pending && left > 0 && (
              <button
                onClick={() =>
                  save({ ...pending, durationMs: Math.max(MIN_DURATION, now - origin) })
                }
              >
                Retry result
              </button>
            )}{" "}
            <button onClick={expire}>Reconnect</button>
          </div>
        )}
      </section>
      {stage === "play" && (
        <button
          className="forfeit"
          onClick={() => finish({ won: false, score: 0, durationMs: Date.now() - origin })}
        >
          Forfeit this life
        </button>
      )}
    </main>
  );
}
