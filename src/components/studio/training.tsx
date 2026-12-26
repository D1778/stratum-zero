"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { tracks, perTrack, type Card, type Review } from "@/lib/studio/common";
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
