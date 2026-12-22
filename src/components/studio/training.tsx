"use client";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { tracks, perTrack, type Card, type Review, type Battle } from "@/lib/studio/common";
import { send, useCommand } from "./request";
import type { StudioData } from "@/lib/db/queries/studio";

function Choices({
  card,
  onPick,
  disabled,
}: {
  card: Card;
  onPick: (i: number) => void;
  disabled: boolean;
}) {
  return (
    <>
      <h2>{card.prompt}</h2>
      <div className="sz-grid answers">
        {card.choices.map((v, i) => (
          <button disabled={disabled} key={i} onClick={() => onPick(i)}>
            <small>{"ABCD"[i]}</small>
            {v}
          </button>
        ))}
      </div>
    </>
  );
}
export function Training({ d }: { d: StudioData }) {
  const router = useRouter();
  const [card, set] = useState<Card>(),
    [review, grade] = useState<Review>(),
    [setNo, select] = useState(1),
    [queue, plan] = useState<number[]>([]),
    [score, points] = useState(0),
    [seconds, tick] = useState(0),
    [deadline, setDeadline] = useState(0),
    [done, finish] = useState(false),
    [misses, miss] = useState<number[]>([]);
  const { busy, error, run } = useCommand();
  const completed = new Set(d.completed);
  useEffect(() => {
    if (!deadline || done) return;
    const end = deadline;
    const t = setInterval(() => {
      const n = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      tick(n);
      if (!n) {
        finish(true);
        router.refresh();
      }
    }, 250);
    return () => clearInterval(t);
  }, [deadline, done, router]);
  function start(ids: number[], timed = false) {
    run(async () => {
      const first = await send<Card>({ action: "drill", id: ids[0] });
      plan(ids.slice(1));
      set(first);
      grade(undefined);
      points(0);
      tick(timed ? 180 : 0);
      setDeadline(timed ? Date.now() + 180000 : 0);
      finish(false);
      miss([]);
    });
  }
  function answer(choice: number) {
    if (!card) return;
    run(async () => {
      const feedback = await send<Review>({ action: "drill", id: card.id, choice });
      grade(feedback);
      if (feedback.correct) points((v) => v + 1);
      else miss((v) => [...v, card.id]);
    });
  }
  function next() {
    if (!queue.length) {
      finish(true);
      router.refresh();
      return;
    }
    run(async () => {
      set(await send<Card>({ action: "drill", id: queue[0] }));
      plan(queue.slice(1));
      grade(undefined);
    });
  }
  function exit() {
    set(undefined);
    tick(0);
    setDeadline(0);
    finish(false);
    router.refresh();
  }
  if (card)
    return (
      <section className="sz-box">
        <div className="sz-row">
          <small>
            {tracks[Math.floor(card.id / perTrack)][0]} · {score} correct{" "}
            {seconds ? `· ${seconds}s` : ""}
          </small>
          <button onClick={exit}>Back to tracks</button>
        </div>
        {done ? (
          <>
            <h2>Session complete</h2>
            <p>
              {score} correct · {misses.length} to review · {queue.length + Number(!review)}{" "}
              unanswered
            </p>
            {!!misses.length && <button onClick={() => start(misses)}>Retry mistakes</button>}
          </>
        ) : (
          <>
            <Choices card={card} disabled={busy || !!review} onPick={answer} />
            {review && (
              <div aria-live="polite">
                <h3>
                  {review.correct
                    ? `Correct · +${review.points} XP`
                    : "Answer · " + review.answer}
                </h3>
                <p>{review.why}</p>
                <button className="sz-primary" disabled={busy} onClick={next}>
                  {queue.length ? "Next drill" : "Finish"}
                </button>
              </div>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
    );
  return (
    <>
      <section className="sz-box">
        <small>Assessment · 10 questions · 180 seconds</small>
        <h2>Mixed mock test</h2>
        <div className="sz-row">
          <select
            aria-label="Mock test"
            value={setNo}
            onChange={(e) => select(+e.target.value)}
          >
            {Array.from({ length: 100 }, (_, i) => (
              <option key={i} value={i + 1}>
                Set {i + 1}
              </option>
            ))}
          </select>
          <button
            className="sz-primary"
            disabled={busy}
            onClick={() =>
              start(
                Array.from(
                  { length: 10 },
                  (_, i) =>
                    ((setNo + i) % tracks.length) * perTrack +
                    ((setNo * 17 + i * 13) % perTrack),
                ),
                true,
              )
            }
          >
            Start mock test
          </button>
        </div>
        <p>
          Practice timer · Each first correct answer earns 5 XP. Review the explanation before
          continuing.
        </p>
        {!!d.mistakes.length && (
          <button disabled={busy} onClick={() => start(d.mistakes.slice(0, 10))}>
            Review mistakes · {d.mistakes.length} pending
          </button>
        )}
      </section>
      {error && <p role="alert">{error}</p>}
      <div className="sz-grid">
        {tracks.map(([title, lesson], i) => {
          const ids = Array.from({ length: perTrack }, (_, j) => i * perTrack + j);
          const left = ids.filter((n) => !completed.has(n));
          return (
            <section className="sz-box" key={title}>
              <small>
                Track {i + 1} · {perTrack - left.length}/{perTrack}
              </small>
              <h2>{title}</h2>
              <p>{lesson}</p>
              <progress value={perTrack - left.length} max={perTrack} />
              <button
                disabled={busy}
                onClick={() => start((left.length ? left : ids).slice(0, 5))}
              >
                {left.length ? "Practice" : "Review"} 5 drills
              </button>
            </section>
          );
        })}
      </div>
    </>
  );
}
export function Duel({ d }: { d: StudioData }) {
  const router = useRouter(),
    [room, show] = useState<Battle>(),
    [code, type] = useState(""),
    [lost, notify] = useState(""),
    [copied, copy] = useState(false);
  const { busy, error, run } = useCommand();
  const version = useRef(0),
    key = "sz-battle:" + d.id;
  const current = room?.code,
    state = room?.state;
  useEffect(() => {
    const v = version.current;
    const invite = new URLSearchParams(location.search).get("join");
    if (invite) {
      queueMicrotask(() => type(invite.toUpperCase()));
      return;
    }
    const saved = sessionStorage.getItem(key);
    if (saved)
      send<Battle>({ action: "check", code: saved })
        .then((r) => {
          if (version.current === v) show(r);
        })
        .catch(() => sessionStorage.removeItem(key));
  }, [key]);
  useEffect(() => {
    if (!current || state === "finished") return;
    let live = true,
      pending = false;
    const t = setInterval(async () => {
      if (document.hidden || pending) return;
      pending = true;
      const v = version.current;
      try {
        const r = await send<Battle>({ action: "check", code: current });
        if (live && version.current === v) {
          show(r);
          notify("");
          if (r.state === "finished") router.refresh();
        }
      } catch {
        if (live) notify("Reconnecting… Rooms expire after 10 minutes in the lobby.");
      } finally {
        pending = false;
      }
    }, 2200);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [current, state, router]);
  function command(action: string, choice?: number) {
    run(async () => {
      version.current++;
      const r = await send<Battle>({
        action,
        code: room?.code || (action === "join" ? code.trim() : undefined),
        choice,
        index: room?.done,
      });
      version.current++;
      show(r);
      sessionStorage.setItem(key, r.code);
      if (r.state === "finished") router.refresh();
    });
  }
  function reset() {
    version.current++;
    if (room?.state === "waiting") send({ action: "leave", code: room.code }).catch(() => {});
    show(undefined);
    type("");
    copy(false);
    notify("");
    sessionStorage.removeItem(key);
  }
  return (
    <section className="sz-box sz-duel">
      {!room ? (
        <>
          <small>Head to head · 90 seconds</small>
          <h2>First contact</h2>
          <p>
            Face the same five drills at the same time. The highest score earns 30 XP. The clock
            starts when both players join.
          </p>
          <div className="sz-row">
            <button disabled={busy} className="sz-primary" onClick={() => command("match")}>
              Find opponent
            </button>
            <button disabled={busy} onClick={() => command("private")}>
              Create private room
            </button>
          </div>
          <h3>Have an invite?</h3>
          <div className="sz-row">
            <input
              aria-label="Room code"
              placeholder="Room code"
              value={code}
              maxLength={10}
              onChange={(e) => type(e.target.value.toUpperCase())}
            />
            <button disabled={busy || code.length !== 10} onClick={() => command("join")}>
              Join room
            </button>
          </div>
        </>
      ) : room.state === "waiting" ? (
        <>
          <small>
            {room.mode === "private" ? "Invite a friend" : "Searching for a player"}
          </small>
          <h2>{room.code}</h2>
          <p>Waiting for your opponent. Keep this tab open.</p>
          <div className="sz-row">
            <button
              onClick={() =>
                run(async () => {
                  await navigator.clipboard.writeText(
                    location.origin + "/studio/battle?join=" + room.code,
                  );
                  copy(true);
                })
              }
            >
              {copied ? "Copied" : "Copy invite link"}
            </button>
            <button onClick={reset}>Cancel</button>
          </div>
        </>
      ) : (
        <>
          <small>
            You · {room.done}/5 &nbsp; Opponent · {room.otherDone}/5
          </small>
          <h2>
            {room.mine} vs {room.theirs} ·{" "}
            {room.state === "live" ? room.remaining + "s" : room.outcome}
          </h2>
          {room.state === "finished" ? (
            <button onClick={reset}>New battle</button>
          ) : room.card ? (
            <Choices card={room.card} onPick={(i) => command("answer", i)} disabled={busy} />
          ) : (
            <p>Waiting for your opponent to finish…</p>
          )}
        </>
      )}
      {(error || lost) && <p role="alert">{error || lost}</p>}
      {lost && room?.state === "live" && <button onClick={reset}>Exit</button>}
    </section>
  );
}
