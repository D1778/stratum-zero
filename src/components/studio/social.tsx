"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { perTrack, tracks } from "@/lib/studio/common";
import type { StudioData } from "@/lib/db/queries/studio";
import { send, useCommand } from "./request";
const scenarios = [
  [
    "Algorithms",
    "Detect repeated IDs in a stream",
    "Compare a set with sorting. Consider the memory limit.",
  ],
  [
    "Algorithms",
    "Calculate a rolling seven-day total",
    "Define window boundaries and explain the running sum.",
  ],
  [
    "Algorithms",
    "Find a shortest route between stations",
    "Distinguish uniform edge costs from variable travel times.",
  ],
  [
    "Algorithms",
    "Implement undo in an editor",
    "Consider two stacks and what happens when a new edit is made.",
  ],
  [
    "Algorithms",
    "Merge ordered event logs",
    "Discuss timestamp ties, pointers and a heap for many logs.",
  ],
  [
    "Backend",
    "Design a booking API for the last seat",
    "Describe a transaction, a uniqueness constraint and a conflict response.",
  ],
  [
    "Backend",
    "Reconcile duplicate payment notifications",
    "Use an event ID, atomic writes and a replay test.",
  ],
  [
    "Backend",
    "Design a leaderboard for a weekly contest",
    "Define the time zone, tie rules and how rankings update.",
  ],
  [
    "Backend",
    "Serve a growing activity feed",
    "Compare cursor pagination and offsets under concurrent writes.",
  ],
  [
    "Backend",
    "Debug a slow product search",
    "Measure a baseline, inspect a query plan and test a targeted index.",
  ],
  [
    "Frontend",
    "Design a responsive code editor",
    "Address keyboard access, small screens and loading time.",
  ],
  [
    "Frontend",
    "Handle an API response arriving out of order",
    "Compare aborting a request and checking a request ID.",
  ],
  [
    "Frontend",
    "Fix a form that loses unsaved edits",
    "Explain draft persistence, privacy and conflict handling.",
  ],
  [
    "Frontend",
    "Reduce rendering cost for 10,000 items",
    "Profile first. Compare pagination and virtualisation.",
  ],
  [
    "Frontend",
    "Build a keyboard-accessible modal",
    "Explain focus trapping, Escape and restoring focus.",
  ],
  [
    "Behavioural",
    "Describe a disagreement about architecture",
    "Explain the shared goal, evidence, decision and what changed.",
  ],
  [
    "Behavioural",
    "Describe a missed deadline",
    "Explain ownership, early communication and prevention.",
  ],
  [
    "Behavioural",
    "Explain a mistake you caught before release",
    "Describe detection, impact, fix and a regression test.",
  ],
  [
    "Behavioural",
    "Describe learning a new stack under pressure",
    "Identify the smallest experiment and how you measured learning.",
  ],
  [
    "Behavioural",
    "Describe helping a teammate get unstuck",
    "Show how you offered support while leaving them ownership.",
  ],
];
const angles = [
  "Explain your approach to a junior teammate.",
  "What could go wrong and how would you respond?",
  "Compare two approaches and justify your choice.",
  "How would you demonstrate success?",
  "What would you prioritise with half the time?",
];
export function Interview({ d }: { d: StudioData }) {
  const [i, pick] = useState(0),
    [draft, set] = useState(String(d.personal.find((n) => n.slug === "q0")?.data.body ?? "")),
    [feedback, show] = useState(false),
    [seconds, tick] = useState(0),
    [saved, save] = useState(false);
  const [area, prompt, rubric] = scenarios[i % scenarios.length],
    router = useRouter();
  const { error, run, busy } = useCommand();
  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => {
      tick(seconds - 1);
      if (seconds === 1) show(true);
    }, 1000);
    return () => clearTimeout(t);
  }, [seconds]);
  function select(n: number) {
    pick(n);
    set(String(d.personal.find((v) => v.slug === "q" + n)?.data.body ?? ""));
    show(false);
    save(false);
    tick(0);
  }
  return (
    <section className="sz-box">
      <small>{d.personal.length}/100 saved · 20 scenarios × 5 follow-ups</small>
      <select
        aria-label="Interview question"
        value={i}
        onChange={(e) => select(+e.target.value)}
      >
        {Array.from({ length: 100 }, (_, n) => (
          <option key={n} value={n}>
            {n + 1}. {scenarios[n % 20][0]} · Round {1 + Math.floor(n / 20)}
          </option>
        ))}
      </select>
      <h2>{prompt}</h2>
      <p>
        {area} · {angles[Math.floor(i / 20)]}
      </p>
      <button onClick={() => tick(seconds ? 0 : 120)}>
        {seconds ? seconds + "s · Stop" : "Start 2-minute practice"}
      </button>
      <textarea
        value={draft}
        maxLength={2000}
        placeholder="Write your answer or speaking notes"
        onChange={(e) => {
          set(e.target.value);
          save(false);
        }}
      />
      <div className="sz-row">
        <button
          className="sz-primary"
          disabled={busy || !draft.trim()}
          onClick={() =>
            run(async () => {
              await send({ action: "note", slug: "q" + i, body: draft });
              save(true);
              router.refresh();
            })
          }
        >
          {saved ? "Saved" : "Save privately"}
        </button>
        <button onClick={() => show(!feedback)}>Review checklist</button>
        <button onClick={() => select((i + 1) % 100)}>Next prompt</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {feedback && (
        <>
          <h3>Self-review</h3>
          <p>{rubric}</p>
          <p>
            {draft.trim().split(/\s+/).filter(Boolean).length} words ·{" "}
            {/[0-9]/.test(draft)
              ? "Check that each number has context."
              : "Could you add a concrete example or a measured outcome?"}{" "}
            End with a trade-off or lesson.
          </p>
        </>
      )}
    </section>
  );
}
export function Mentor({ d }: { d: StudioData }) {
  const [q, type] = useState(""),
    [answer, show] = useState("");
  const { error, run, busy } = useCommand();
  const next = tracks
    .map(([title], i) => ({
      title,
      mistakes: d.mistakes.filter((v) => Math.floor(v / perTrack) === i).length,
      n: d.completed.filter((v) => Math.floor(v / perTrack) === i).length,
    }))
    .sort((a, b) => b.mistakes - a.mistakes || a.n - b.n)[0];
  const p =
    ["p1", "p4", "p9", "p16", "p21", "p27", "p28", "p31", "p39"].find(
      (v) => !d.solved.includes(v),
    ) ?? d.daily.slug;
  return (
    <>
      <section className="sz-box">
        <small>Practice recommendations · Based on completed work</small>
        <h2>Next up · {next.title}</h2>
        <p>
          {next.mistakes
            ? "You have " +
              next.mistakes +
              " unanswered mistakes in this track. Review them before moving on."
            : "You have completed " +
              next.n +
              " drills in this track. Try five, then explain the solution to one coding problem aloud."}
        </p>
        <div className="sz-row">
          <Link href="/studio/learn" className="sz-primary">
            Open learning paths
          </Link>
          <Link className="sz-link" href={"/studio/code/" + p}>
            Recommended challenge
          </Link>
          <Link className="sz-link" href="/studio/interview">
            Rehearse an answer
          </Link>
        </div>
      </section>
      <section className="sz-box">
        <h2>AI tutor</h2>
        {!d.ai ? (
          <p>
            Gemini coaching is offline. You can still use the recommendations above and reveal
            hints in Code Arena.
          </p>
        ) : (
          <>
            <p>
              This question goes to Google Gemini. Free-tier prompts and replies may be used to
              improve Google products. Leave out personal data, credentials and confidential
              code.
            </p>
            <textarea
              value={q}
              maxLength={2000}
              aria-label="Ask Gemini about programming"
              placeholder="Ask for help with a concept"
              onChange={(e) => type(e.target.value)}
            />
            <button
              disabled={busy || !q.trim()}
              onClick={() =>
                run(async () =>
                  show((await send<{ answer: string }>({ action: "coach", body: q })).answer),
                )
              }
            >
              {busy ? "Thinking…" : "Ask AI tutor"}
            </button>
            {answer && <pre>{answer}</pre>}
            {error && <p role="alert">{error}</p>}
          </>
        )}
      </section>
    </>
  );
}
export function Community({ d }: { d: StudioData }) {
  const router = useRouter(),
    [topic, pick] = useState("General"),
    [body, write] = useState(""),
    [parent, reply] = useState<string>(),
    [filter, select] = useState("All");
  const { error, run, busy } = useCommand();
  const topics = ["General", "Algorithms", "Careers", "Study groups", "Showcase"];
  function act(data: object) {
    run(async () => {
      await send(data);
      router.refresh();
    });
  }
  const feed = d.feed.filter(
    (p) =>
      filter === "All" ||
      (filter === "Following" && d.following.includes(p.player)) ||
      (filter === "Reported" && p.reports) ||
      filter === p.topic,
  );
  function item(p: StudioData["feed"][number]) {
    const own = d.id === p.player,
      vote = d.votes.includes(p.id),
      follow = d.following.includes(p.player),
      report = d.reports.includes(p.id);
    return (
      <article className="sz-box" key={p.id}>
        <small>
          {p.name} · {p.topic} · {p.date.toISOString().slice(0, 10)}{" "}
          {p.parent ? " · Reply" : ""} {p.reports > 0 ? " · Reports " + p.reports : ""}
        </small>
        <p style={{ whiteSpace: "pre-wrap" }}>{p.body}</p>
        <div className="sz-row">
          <button
            disabled={busy}
            aria-pressed={vote}
            onClick={() => act({ action: "vote", slug: p.id, on: !vote })}
          >
            ▲ {p.votes}
          </button>
          {!p.parent && (
            <button
              onClick={() => {
                reply(p.id);
                pick(p.topic);
                document.getElementById("compose")?.focus();
              }}
            >
              Reply
            </button>
          )}
          {!own && (
            <>
              <button
                disabled={busy}
                onClick={() => act({ action: "follow", slug: p.player, on: !follow })}
              >
                {follow ? "Unfollow" : "Follow"}
              </button>
              <button
                disabled={busy}
                onClick={() => act({ action: "report", slug: p.id, on: !report })}
              >
                {report ? "Undo report" : "Report"}
              </button>
            </>
          )}
          {(own || d.admin) && (
            <button
              disabled={busy}
              onClick={() => {
                if (confirm("Remove this post and any replies?"))
                  act({ action: "remove", slug: p.id });
              }}
            >
              Remove
            </button>
          )}
        </div>
        {!p.parent &&
          d.feed
            .filter((r) => r.parent === p.id)
            .reverse()
            .map(item)}
      </article>
    );
  }
  return (
    <>
      <section className="sz-box">
        <small>
          {parent
            ? "Replying to " + d.feed.find((v) => v.id === parent)?.name
            : "Visible to all Studio members"}
        </small>
        <textarea
          id="compose"
          placeholder="Share an approach or find a study partner…"
          value={body}
          maxLength={2000}
          onChange={(e) => write(e.target.value)}
        />
        <div className="sz-row">
          <select
            aria-label="Post topic"
            value={topic}
            disabled={!!parent}
            onChange={(e) => pick(e.target.value)}
          >
            {topics.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <button
            className="sz-primary"
            disabled={busy || !body.trim()}
            onClick={() =>
              run(async () => {
                await send({ action: "post", topic, body, parent });
                write("");
                reply(undefined);
                select("All");
                router.refresh();
              })
            }
          >
            {parent ? "Post reply" : "Publish"}
          </button>
          {parent && <button onClick={() => reply(undefined)}>Cancel reply</button>}
        </div>
        {error && <p role="alert">{error}</p>}
      </section>
      <div className="sz-row">
        <select
          aria-label="Filter posts"
          value={filter}
          onChange={(e) => select(e.target.value)}
        >
          {["All", "Following", ...topics, ...(d.admin ? ["Reported"] : [])].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <button onClick={() => router.refresh()}>Refresh</button>
        <small>Latest 100 posts and replies</small>
      </div>
      {feed.filter((p) => !p.parent || !feed.some((v) => v.id === p.parent)).map(item)}
      {!feed.length && <p>No messages here yet.</p>}
    </>
  );
}
