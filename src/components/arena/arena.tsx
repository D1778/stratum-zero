"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Flame, Lightbulb, Pause, Volume2, VolumeX, X } from "lucide-react";
import { setSoundPreference } from "@/app/actions";
import { Expiry, Redemption } from "../minigames/redemption";
import type { GameResult } from "@/lib/game/minigame-rules";
import { Launch } from "../launch/launch";
import { Portal } from "../portal/portal";
import { CardBack, CardReveal, CategoryFace } from "./card-reveal";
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
import { REVEAL_ALLOWANCE_MS, GRACE_MS, SPRINT_LENGTH, INITIAL_LIVES } from "@/lib/game/rules";

type Props = {
  level: Level;
  name: string;
  admin: boolean;
  sound: boolean;
  initialId: string | null;
  active: (Stats & { attempted: number }) | null;
};
const names = {
  mcq: "Multiple choice",
  output_prediction: "Predict the output",
  case_study: "Case study",
  debugging: "Debug",
};
async function request<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch("/api/sprints" + path, {
    method: body === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (response.status === 401) {
    window.location.replace("/sign-in");
    throw Error("Please sign in again.");
  }
  const data = await response.json();
  if (!response.ok) throw Error(data.error || "Unable to load your sprint.");
  return data;
}

async function resolveRun(
  runId: string,
  result: GameResult | { skip: true },
): Promise<Feedback> {
  const response = await fetch("/api/minigames/" + runId + "/result", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(result),
  });
  const reply = await response.json();
  if (!response.ok) throw Error(reply.error || "Could not save result.");
  try {
    sessionStorage.removeItem("sz:" + runId + ":board");
  } catch {}
  return reply;
}
function chime(ctx: AudioContext | null, correct: boolean) {
  if (!ctx || ctx.state !== "running") return;
  const notes = correct ? [523, 659, 784] : [330];
  notes.forEach((hz, i) => {
    const oscillator = ctx.createOscillator(),
      gain = ctx.createGain(),
      start = ctx.currentTime + i * 0.085;
    oscillator.type = correct ? "sine" : "triangle";
    oscillator.frequency.setValueAtTime(hz, start);
    if (!correct) oscillator.frequency.exponentialRampToValueAtTime(165, start + 0.24);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.14, start + 0.012);
    gain.gain.setValueAtTime(0.11, start + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.26);
  });
}
function Points({ points }: { points: number }) {
  const value = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = value.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let frame = 0;
    function tick(now: number) {
      const progress = Math.max(0, Math.min(1, (now - start) / 420));
      if (el) el.textContent = "+" + Math.round(points * (1 - (1 - progress) ** 3)) + " points";
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    tick(start);
    return () => cancelAnimationFrame(frame);
  }, [points]);
  return (
    <span>
      <span className="sr-only">+{points} points</span>
      <span aria-hidden ref={value}>
        +{points} points
      </span>
    </span>
  );
}
function Clock({
  round,
  receivedAt,
  paused,
  onTimeout,
}: {
  round: Round;
  receivedAt: number;
  paused: boolean;
  onTimeout: () => void;
}) {
  const [deadline] = useState(
    () =>
      receivedAt + round.servedAt + REVEAL_ALLOWANCE_MS + round.timeLimitMs - round.serverNow,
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

export function Arena({ level: initialLevel, name, admin, sound, initialId, active }: Props) {
  const router = useRouter();
  const [level, setLevel] = useState(initialLevel);
  const [entry, setEntry] = useState<"ready" | "press" | "portal" | "inside">(
    initialId ? "inside" : "ready",
  );
  const [revealing, setRevealing] = useState(false);
  const [receivedAt, setReceivedAt] = useState(0);
  const [soundError, setSoundError] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const chip = useRef<HTMLSpanElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const preference = useRef(Promise.resolve());
  const finishPortal = useCallback(() => setEntry("inside"), []);
  const finishReveal = useCallback(() => setRevealing(false), []);
  const locked = revealing || entry !== "inside";
  const portal = entry === "portal";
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
  const [playing, setPlaying] = useState(false);
  const [origin, setOrigin] = useState(0);
  const mini = feedback?.minigame;
  const pending = mini?.won === null;
  function restoreRun(reply: Feedback | null) {
    const gameRun = reply?.minigame;
    let resume = false;
    if (gameRun?.won === null) {
      setOrigin(Date.now() - (gameRun.serverNow - gameRun.startedAt));
      try {
        resume = !!sessionStorage.getItem("sz:" + gameRun.runId + ":board");
      } catch {}
    }
    setPlaying(resume);
  }
  const waiting = !!current && !feedback;
  const sid = game?.sprintId;
  function toggleSound() {
    const enabled = mute;
    if (enabled) unlock(true);
    else {
      const old = soundCtx.current;
      soundCtx.current = null;
      void old?.close().catch(() => {});
      setAudioBlocked(false);
    }
    setMute(!enabled);
    // Serialize rapid toggles so a slow response cannot restore the earlier setting.
    preference.current = preference.current.then(async () => {
      try {
        setSoundError(!(await setSoundPreference(enabled)));
      } catch {
        setSoundError(true);
      }
    });
  }
  function unlock(preview = false) {
    if (mute && !preview) return;
    try {
      if (!soundCtx.current || soundCtx.current.state === "closed")
        soundCtx.current = new AudioContext();
      const ctx = soundCtx.current;
      if (!preview && ctx.state === "running") return;
      const check = () => {
        if (soundCtx.current !== ctx) return;
        setAudioBlocked(ctx.state !== "running");
        if (preview) chime(ctx, true);
      };
      if (ctx.state === "running") check();
      else {
        const timer = window.setTimeout(() => {
          if (soundCtx.current === ctx && ctx.state !== "running") setAudioBlocked(true);
        }, 1500);
        void ctx
          .resume()
          .then(check, check)
          .finally(() => window.clearTimeout(timer));
      }
    } catch {
      setAudioBlocked(true);
    }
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
    (
      id: string | null,
      advance = false,
      dealAfter = 0,
      skipRunId?: string,
      restart?: import("@/lib/game/restart").Restart,
    ) =>
      run(async () => {
        const sprint = id ?? (await request<Stats>("", { level: level.id, restart })).sprintId;
        if (skipRunId) {
          const reply = await resolveRun(skipRunId, { skip: true });
          if (reply.sprintEnded) {
            router.push("/sprint/" + sprint + "/summary");
            return;
          }
        }
        restoreId.current = sprint;
        const test =
          process.env.NODE_ENV !== "production" &&
          new URLSearchParams(location.search).get("sz_test") === "1";
        window.history.replaceState(
          null,
          "",
          "/play?run=" + sprint + (test ? "&sz_test=1" : ""),
        );
        let state = id && !advance ? await request<State>("/" + sprint) : null;
        if (state && state.status !== "active") {
          location.replace("/sprint/" + sprint + "/summary");
          return;
        }
        if (!state?.current) {
          // Keep the server's reveal allowance for the cards, even with a fast connection.
          const wait = dealAfter - performance.now();
          if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
          const data = await request<Round & Stats>("/" + sprint + "/next", {});
          state = { ...data, current: data, feedback: null };
          setRevealing(!matchMedia("(prefers-reduced-motion: reduce)").matches);
        } else {
          setRevealing(false);
        }
        setReceivedAt(performance.now());
        setHint("");
        setSelected(state.feedback?.submission ?? null);
        restoreRun(state.feedback);
        setGame(state);
        if (!dealAfter) window.scrollTo({ top: 0 });
      }),
    [level.id, run, router],
  );
  function launch(fresh = false) {
    if (entry !== "ready" || inFlight.current) return;
    unlock();
    setEntry("press");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (active && !fresh) setLevel(levels[active.level - 1]);
    const restart =
      active && fresh ? { sprintId: active.sprintId, attempted: active.attempted } : undefined;
    void load(
      active && !fresh ? active.sprintId : null,
      false,
      performance.now() + (reduced ? 0 : 1500),
      undefined,
      restart,
    );
  }
  useEffect(() => {
    if (entry !== "press") return;
    const id = window.setTimeout(() => setEntry("portal"), 120);
    return () => clearTimeout(id);
  }, [entry]);
  useEffect(() => {
    if (entry === "inside") window.scrollTo({ top: 0 });
  }, [entry]);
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
    if (!feedback || locked) return;
    dialog.current?.close();
    result.current?.focus({ preventScroll: true });
    result.current?.scrollIntoView({ block: "nearest" });
  }, [feedback, locked]);
  const submit = useCallback(
    (choice: Choice | null) => {
      if (!sid || !current || feedback) return;
      void run(async () => {
        const reply = await request<Feedback>("/" + sid + "/answer", {
          itemId: current.itemId,
          submission: choice,
        });
        restoreRun(reply);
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
    if (pending) {
      setPlaying(true);
      return;
    }
    if (feedback.sprintEnded) router.push("/sprint/" + game.sprintId + "/summary");
    else void load(game.sprintId, true);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        !current ||
        playing ||
        locked ||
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
        if (feedback && !pending) proceed();
        else if (!feedback && selected) submit(selected);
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
  const warning = error ? (
    <div role="alert" className="game-error">
      {error}{" "}
      <button
        disabled={busy || portal}
        onClick={() =>
          restoreId.current ? void load(restoreId.current) : window.location.reload()
        }
      >
        Reconnect
      </button>{" "}
      · <Link href="/">Levels</Link>
    </div>
  ) : audioBlocked ? (
    <p role="status">
      Audio unavailable. Allow sound for this site, then turn sound off and on.
    </p>
  ) : soundError ? (
    <p role="status">Sound changed for this visit. Could not save the preference.</p>
  ) : null;

  function scene(content: ReactNode) {
    return (
      <>
        {entry !== "inside" && (
          <Launch
            name={name}
            admin={admin}
            active={active}
            level={level}
            select={setLevel}
            muted={mute}
            toggleSound={toggleSound}
            pressed={entry !== "ready"}
            portal={portal}
            start={launch}
            warning={warning}
          />
        )}
        <div ref={target} className={"arena-stage" + (portal ? " entering" : "")}>
          {content}
        </div>
        {portal && (
          <Portal destination={target} audio={soundCtx} muted={mute} finish={finishPortal} />
        )}
      </>
    );
  }
  if (!game || !q || !current) {
    if (entry === "ready" || entry === "press") return scene(null);
    return scene(
      <main className="arena awaiting" data-level={level.id}>
        <header className="flight">
          <div className="flight-top">
            <strong>
              {level.name} · {level.difficulty}
            </strong>
            <span className="life-row" aria-hidden="true">
              {Array.from({ length: INITIAL_LIVES }, (_, i) => (
                <LifeHexagon key={i} filled />
              ))}
            </span>
          </div>
          <div className="metrics">
            <div>
              <small>Question</small>
              <strong>
                – <span>/ {SPRINT_LENGTH}</span>
              </strong>
            </div>
            <div>
              <small>Score</small>
              <strong>–</strong>
            </div>
            <div>
              <small>Streak</small>
              <strong>–</strong>
            </div>
            <div className="time-ring">–</div>
          </div>
        </header>
        {error ? (
          warning
        ) : (
          <div className="pending-deal" role="status">
            <span className="deck-stack" aria-hidden="true">
              <CardBack />
            </span>
            <span>Drawing question…</span>
          </div>
        )}
      </main>,
    );
  }
  if (playing && mini && pending) {
    const reconnect = () => {
      setPlaying(false);
      void load(game.sprintId);
    };
    function saveResult(result: GameResult) {
      if (!current || !mini) return;
      void run(async () => {
        const reply = await resolveRun(mini.runId, result);
        setPlaying(false);
        setGame({ ...reply, current, feedback: reply });
        if (!mute) chime(soundCtx.current, !!reply.minigame?.won);
      });
    }
    return (
      <Redemption
        key={mini.runId}
        run={mini}
        origin={origin}
        busy={busy}
        error={error}
        expire={reconnect}
        save={saveResult}
      />
    );
  }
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
  return scene(
    <main
      className="arena"
      data-level={game.level}
      onPointerDown={() => unlock()}
      onKeyDown={() => unlock()}
      onClickCapture={() => unlock()}
    >
      <header className="flight" inert={locked}>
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
            <button aria-label={mute ? "Enable sound" : "Mute sound"} onClick={toggleSound}>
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
          {locked ? (
            <div className="time-ring" aria-hidden="true">
              –
            </div>
          ) : (
            <Clock
              key={current.itemId}
              round={current}
              receivedAt={receivedAt}
              paused={!!feedback || busy || !!error}
              onTimeout={timeout}
            />
          )}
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
        ref={panel}
        inert={locked}
        className={
          "console-panel" + (feedback && !feedback.correct && !mini?.won ? " shake" : "")
        }
        data-type={q.type}
        key={current.itemId}
      >
        <div className="question-top">
          <span ref={chip} className="category-chip" data-category={q.category}>
            <CategoryFace category={q.category} />
          </span>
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
            className={"verdict " + (feedback.correct || mini?.won ? "win" : "loss")}
            role="status"
            tabIndex={-1}
            ref={result}
          >
            <h2>
              {feedback.correct ? (
                <>
                  <Check />
                  Correct <Points points={feedback.points} />
                </>
              ) : mini?.won ? (
                <>
                  <Check /> Life kept <Points points={mini.redemptionPoints ?? 0} />
                </>
              ) : (
                <>
                  <X />
                  {feedback.timedOut ? "Time’s up" : "Incorrect"}
                  <span>{pending ? "Life at risk" : "−1 life"}</span>
                </>
              )}
            </h2>
            <p>{feedback.explanation}</p>
            {mini && pending && (
              <Expiry key={mini.runId} run={mini} onExpire={() => void load(game.sprintId)} />
            )}
            {mini?.won === false && <small>Life lost · {game.livesLeft} remaining</small>}
            <div className="life-options">
              <button className="button primary" disabled={busy} onClick={proceed}>
                {pending
                  ? "Redeem your life"
                  : feedback.sprintEnded
                    ? "View summary"
                    : "Next question"}
                <ArrowRight size={17} />
              </button>
              {pending && mini && (
                <button
                  type="button"
                  className="button skip-life"
                  disabled={busy}
                  onClick={() => void load(game.sprintId, true, 0, mini.runId)}
                >
                  {game.livesLeft === 1
                    ? "Lose last life and end sprint"
                    : current.position === SPRINT_LENGTH
                      ? "Lose 1 life and finish sprint"
                      : "Lose 1 life and continue"}
                </button>
              )}
            </div>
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
      {revealing && (
        <CardReveal
          key={"deal-" + current.itemId}
          category={q.category}
          chip={chip}
          panel={panel}
          finish={finishReveal}
        />
      )}
      <dialog ref={dialog} className="pause-menu" aria-labelledby="menu-heading">
        <h2 id="menu-heading">Sprint menu</h2>
        <p>
          The clock keeps running. Leaving saves your progress for free. Replacing this sprint
          later costs 1 leaderboard point per answered question.
        </p>
        <button className="button primary" onClick={() => dialog.current?.close()}>
          Resume
        </button>
        <button className="button" onClick={toggleSound}>
          {mute ? <VolumeX size={17} /> : <Volume2 size={17} />}
          {mute ? "Enable sound" : "Mute sound"}
        </button>
        <Link className="button" href="/profile">
          Profile
        </Link>
        <Link className="button" href="/leaderboard">
          Leaderboard
        </Link>
        <Link className="button" href="/">
          Leave Arena
        </Link>
      </dialog>
    </main>,
  );
}
