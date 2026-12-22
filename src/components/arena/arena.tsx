"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChevronLeft,
  Flame,
  Lightbulb,
  Pause,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { SignOut } from "../auth/sign-out";
import { Card } from "../ui/card";
import { LifeHexagon } from "../ui/life-hexagon";
import { levels, type Level } from "@/lib/game/levels";
import {
  choiceIndex,
  type State,
  type Feedback,
  type Stats,
  type Round,
  type Choice,
} from "@/lib/game/sprint";
import { REVEAL_ALLOWANCE_MS, GRACE_MS, SPRINT_LENGTH, timeLimit } from "@/lib/game/rules";

type Props = {
  level: Level;
  name: string;
  admin: boolean;
  sound: boolean;
  initialId: string | null;
  active: Stats | null;
};
const names = {
  mcq: "Multiple choice",
  output_prediction: "Predict the output",
  case_study: "Case study",
  debugging: "Debug",
};
const categories = {
  tech_gk: "Tech GK",
  current_affairs: "Current affairs",
  concepts: "Concepts",
  output: "Predict the output",
  debug: "Debug",
  case_study: "Case study",
};
async function request<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch("/api/sprints" + path, {
    method: body === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (response.status === 401) {
    location.assign("/sign-in");
    throw Error("Please sign in again.");
  }
  const data = await response.json();
  if (!response.ok) throw Error(data.error || "Unable to load your sprint.");
  return data;
}

function chime(ctx: AudioContext | null, correct: boolean) {
  if (!ctx || ctx.state !== "running") return;
  const notes = correct ? [523, 659, 784] : [120];
  notes.forEach((hz, i) => {
    const oscillator = ctx.createOscillator(),
      gain = ctx.createGain(),
      start = ctx.currentTime + i * 0.085;
    oscillator.type = correct ? "sine" : "triangle";
    oscillator.frequency.setValueAtTime(hz, start);
    if (!correct) oscillator.frequency.exponentialRampToValueAtTime(46, start + 0.24);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.075, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.26);
  });
}
function Clock({
  round,
  paused,
  onTimeout,
}: {
  round: Round;
  paused: boolean;
  onTimeout: () => void;
}) {
  const [deadline] = useState(
    () =>
      performance.now() +
      round.servedAt +
      REVEAL_ALLOWANCE_MS +
      round.timeLimitMs -
      round.serverNow,
  );
  const [until] = useState(() => Math.min(performance.now() + round.timeLimitMs, deadline));
  const [ms, setMs] = useState(() => Math.max(0, until - performance.now()));
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      const left = until - performance.now();
      setMs(Math.max(left, 0));
      if (performance.now() > deadline + GRACE_MS + 100) {
        clearInterval(timer);
        onTimeout();
      }
    }, 160);
    return () => clearInterval(timer);
  }, [deadline, until, onTimeout, paused]);
  return (
    <div
      role="timer"
      aria-label={Math.ceil(ms / 1000) + " seconds remaining"}
      className={"time-ring" + (ms < 5500 ? " urgent" : "")}
    >
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r="26" />
        <circle
          cx="30"
          cy="30"
          r="26"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - (100 * ms) / round.timeLimitMs}
        />
      </svg>
      <span>{Math.ceil(ms / 1000)}</span>
    </div>
  );
}

export function Arena({ level, name, admin, sound, initialId, active }: Props) {
  const [game, setGame] = useState<State | null>(null);
  const [busy, setBusy] = useState(!!initialId);
  const [selected, setSelected] = useState<Choice | null>(null);
  const [hint, setHint] = useState("");
  const [error, setError] = useState("");
  const [mute, setMute] = useState(!sound);
  const dialog = useRef<HTMLDialogElement>(null);
  const soundCtx = useRef<AudioContext | null>(null);
  const inFlight = useRef(false);
  const started = useRef(false);
  const result = useRef<HTMLDivElement>(null);
  const restoreId = useRef(initialId);
  const current = game?.current,
    feedback = game?.feedback,
    q = current?.question;
  const waiting = !!current && !feedback;
  const sid = game?.sprintId;
  function unlock() {
    if (mute || !window.AudioContext) return;
    try {
      soundCtx.current ??= new AudioContext();
      void soundCtx.current.resume().catch(() => {});
    } catch {}
  }
  const run = useCallback(async (task: () => Promise<void>) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reach the server.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, []);
  const load = useCallback(
    (id: string | null, advance = false) =>
      run(async () => {
        const sprint = id ?? (await request<Stats>("", { level: level.id })).sprintId;
        restoreId.current = sprint;
        window.history.replaceState(null, "", "/play?run=" + sprint);
        let state = id && !advance ? await request<State>("/" + sprint) : null;
        if (state && state.status !== "active") {
          location.replace("/sprint/" + sprint + "/summary");
          return;
        }
        if (!state?.current) {
          const data = await request<Round & Stats>("/" + sprint + "/next", {});
          state = { ...data, current: data, feedback: null };
        }
        setHint("");
        setSelected(state.feedback?.submission ?? null);
        setGame(state);
        window.scrollTo({ top: 0 });
      }),
    [level.id, run],
  );
  useEffect(() => {
    if (initialId && !started.current) {
      started.current = true;
      void Promise.resolve().then(() => load(initialId));
    }
  }, [initialId, load]);
  useEffect(
    () => () => {
      void soundCtx.current?.close();
    },
    [],
  );
  useEffect(() => {
    if (!feedback) return;
    dialog.current?.close();
    result.current?.focus({ preventScroll: true });
    result.current?.scrollIntoView({ block: "nearest" });
  }, [feedback]);
  const submit = useCallback(
    (choice: Choice | null) => {
      if (!sid || !current || feedback) return;
      void run(async () => {
        const reply = await request<Feedback>("/" + sid + "/answer", {
          itemId: current.itemId,
          submission: choice,
        });
        setGame({ ...reply, current, feedback: reply });
        setSelected(choice);
        if (!mute) chime(soundCtx.current, reply.correct);
      });
    },
    [sid, current, feedback, mute, run],
  );
  const timeout = useCallback(() => submit(null), [submit]);
  function ask() {
    if (!sid || !current || feedback || hint || !current.hasClue) return;
    void run(async () =>
      setHint(
        (await request<{ hint: string }>("/" + sid + "/hint", { itemId: current.itemId })).hint,
      ),
    );
  }
  function proceed() {
    if (!game || !feedback) return;
    if (feedback.sprintEnded) location.assign("/sprint/" + game.sprintId + "/summary");
    else void load(game.sprintId, true);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        !current ||
        busy ||
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector("dialog[open]")
      )
        return;
      if (e.code === "Space" && e.target === document.body) {
        e.preventDefault();
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        dialog.current?.showModal();
        return;
      }
      if (e.key === "Enter") {
        if (e.target instanceof Element && e.target.closest("a,button:not(.answer-key)"))
          return;
        e.preventDefault();
        if (feedback) proceed();
        else if (selected) submit(selected);
        return;
      }
      if (!waiting) return;
      if (e.key.toLowerCase() === "h") {
        e.preventDefault();
        ask();
      }
      if (/^[1-4]$/.test(e.key)) {
        const n = Number(e.key);
        if (q?.options) setSelected({ optionIndex: n - 1 });
        else if (current.lines?.[n - 1]?.length) setSelected({ line: n });
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const warning = error && (
    <div role="alert" className="game-error">
      {error} <button onClick={() => void load(restoreId.current)}>Reconnect</button> ·{" "}
      <Link href="/">Levels</Link>
    </div>
  );
  if (!game || !q || !current)
    return (
      <main className="access">
        <Card className="player-card launcher" data-level={level.id}>
          <div className="art" aria-hidden="true">
            <span />
          </div>
          <div className="player-content">
            <span className="stratum-label">
              Level {level.id} · {level.difficulty}
            </span>
            <h1>{level.name}</h1>
            <p>
              Signed in as <strong>{name}</strong>
            </p>
            <div className="launch-details">
              <strong>10 questions · 3 lives</strong>
              <span>
                {timeLimit(level.id, "mcq") / 1000}–{timeLimit(level.id, "case_study") / 1000}s
                per question
              </span>
            </div>
            {active && active.level !== level.id && (
              <p>Starting here ends your active sprint on {levels[active.level - 1].name}.</p>
            )}
            {warning}
            <button
              className="button primary launch-start"
              disabled={busy}
              onClick={() => {
                unlock();
                void load(null);
              }}
            >
              {busy ? "Connecting…" : "Begin Descent"}
              <ArrowDown size={18} />
            </button>
            <div className="player-actions">
              <Link className="button" href="/">
                <ChevronLeft size={18} />
                Change level
              </Link>
              <SignOut />
            </div>
            {admin && (
              <Link className="inline-block mt-3 p-3 text-portal-cyan" href="/admin/questions">
                Manage questions
              </Link>
            )}
          </div>
        </Card>
      </main>
    );
  const stratum = levels[game.level - 1];
  const chosen = choiceIndex(selected),
    right = choiceIndex(feedback?.correctAnswer);
  function state(i: number) {
    if (feedback && right === i) return " correct";
    return i === chosen ? (feedback ? " incorrect" : " selected") : "";
  }
  function mark(i: number) {
    return feedback && right === i ? (
      <Check aria-label="Correct" size={19} />
    ) : feedback && chosen === i ? (
      <X aria-label="Incorrect" size={18} />
    ) : null;
  }
  return (
    <main className="arena" data-level={game.level} onPointerDown={unlock} onKeyDown={unlock}>
      <header className="flight">
        <div className="flight-top">
          <strong>
            {stratum.name} · {stratum.difficulty}
          </strong>
          <span className="life-row" aria-label={game.livesLeft + " lives remaining"}>
            {[1, 2, 3].map((i) => (
              <span key={i} className={i > game.livesLeft ? "spent" : ""}>
                <LifeHexagon filled={i <= game.livesLeft} />
              </span>
            ))}
          </span>
          <div className="flight-controls">
            <button
              aria-label={mute ? "Enable sound" : "Mute sound"}
              onClick={() => setMute(!mute)}
            >
              {mute ? <VolumeX /> : <Volume2 />}
            </button>
            <button aria-label="Pause menu" onClick={() => dialog.current?.showModal()}>
              <Pause />
            </button>
          </div>
        </div>
        <div className="metrics">
          <div>
            <small>Question</small>
            <strong>
              {current.position} <span>/ {SPRINT_LENGTH}</span>
            </strong>
          </div>
          <div>
            <small>Score</small>
            <strong>{game.score}</strong>
          </div>
          <div>
            <small>Streak</small>
            <strong>
              <Flame size={19} />
              {game.streak}
            </strong>
          </div>
          <Clock
            key={current.itemId}
            round={current}
            paused={!!feedback || busy}
            onTimeout={timeout}
          />
        </div>
        <div className="progress-strip">
          {Array.from({ length: 10 }, (_, i) => (
            <span
              key={i}
              className={
                i < current.position - 1 ? "done" : i === current.position - 1 ? "now" : ""
              }
            />
          ))}
        </div>
      </header>
      <section
        className={"console-panel" + (feedback && !feedback.correct ? " shake" : "")}
        data-type={q.type}
        key={current.itemId}
      >
        <div className="question-top">
          <span>{categories[q.category]}</span>
          {q.code && <small>{q.code.language}</small>}
        </div>
        <h1>{q.prompt}</h1>
        {q.scenario && <p className="story">{q.scenario}</p>}
        {current.lines && (
          <div className="program" role="group" aria-label={names[q.type]}>
            {current.lines.map((line, i) => {
              const row = (
                <>
                  <b>{i + 1}</b>
                  <code>
                    {line.map((token, k) => (
                      <span style={{ color: token.color }} key={k}>
                        {token.content}
                      </span>
                    ))}
                  </code>
                  {mark(i)}
                </>
              );
              return q.type === "debugging" ? (
                <button
                  className={"answer-key instruction" + state(i)}
                  key={i}
                  disabled={!line.length || busy || !!feedback}
                  aria-pressed={chosen === i}
                  onClick={() => setSelected({ line: i + 1 })}
                >
                  {row}
                </button>
              ) : (
                <div className="instruction" key={i}>
                  {row}
                </div>
              );
            })}
          </div>
        )}
        {q.options && (
          <div className="answers">
            {q.options.map((option, i) => (
              <button
                key={i}
                className={"answer-key" + state(i)}
                disabled={busy || !!feedback}
                aria-pressed={chosen === i}
                onClick={() => setSelected({ optionIndex: i })}
              >
                <b>{i + 1}</b>
                <span>{option}</span>
                {mark(i)}
              </button>
            ))}
          </div>
        )}
        {hint && (
          <p className="hint-text">
            <Lightbulb size={16} />
            {hint}
          </p>
        )}
        {warning}
        {feedback ? (
          <div
            className={"verdict " + (feedback.correct ? "win" : "loss")}
            role="status"
            tabIndex={-1}
            ref={result}
          >
            <h2>
              {feedback.correct ? (
                <>
                  <Check />
                  Correct <span>+{feedback.points} points</span>
                </>
              ) : (
                <>
                  <X />
                  {feedback.timedOut ? "Time’s up" : "Incorrect"}
                  <span>−1 life</span>
                </>
              )}
            </h2>
            <p>{feedback.explanation}</p>
            {!feedback.correct && (
              <small>Life redemption is unavailable in this preview.</small>
            )}
            <button className="button primary" disabled={busy} onClick={proceed}>
              {feedback.sprintEnded ? "View summary" : "Next question"}
              <ArrowRight size={17} />
            </button>
          </div>
        ) : (
          <div className="answer-actions">
            <button
              className="button clue"
              disabled={busy || !!hint || !current.hasClue}
              onClick={ask}
            >
              <Lightbulb size={17} />
              {hint ? "Hint used" : current.hintUsed ? "Show hint" : "Hint"}
              <kbd>H</kbd>
            </button>
            <button
              className="button primary"
              disabled={!selected || busy}
              onClick={() => submit(selected)}
            >
              Submit answer <ArrowRight size={18} />
            </button>
          </div>
        )}
      </section>
      <dialog ref={dialog} className="pause-menu">
        <h2>Sprint menu</h2>
        <p>The clock keeps running. Your progress is saved automatically.</p>
        <button className="button primary" onClick={() => dialog.current?.close()}>
          Resume
        </button>
        <Link className="button" href="/">
          Leave Arena
        </Link>
      </dialog>
    </main>
  );
}
