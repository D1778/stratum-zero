"use client";
import { useState, useEffect, useRef } from "react";
import { Editor } from "./code";
const tasks = [
  [
    "Show pilot names in descending XP order.",
    "SELECT name FROM pilots ORDER BY xp DESC",
    "Zoe|Jay|Nia|Ira|Kai",
  ],
  [
    "Return each team and its total XP, highest total first.",
    "SELECT team, SUM(xp) FROM pilots GROUP BY team ORDER BY SUM(xp) DESC",
    "Abyss,270|Core,160|Surface,55",
  ],
  [
    "List names of pilots without solves.",
    "SELECT name FROM pilots LEFT JOIN solves ON id = pilot_id WHERE pilot_id IS NULL",
    "Zoe",
  ],
  [
    "List each pilot with two or more solves and their solve count.",
    "SELECT name, COUNT(*) FROM pilots JOIN solves ON id=pilot_id GROUP BY id HAVING COUNT(*) >= 2",
    "Ira,2",
  ],
];
type Output = { columns: string[]; rows: string[][]; error?: string };
function Sql() {
  const [query, set] = useState("SELECT * FROM pilots ORDER BY xp DESC;"),
    [task, pick] = useState(0),
    [out, display] = useState<Output>(),
    [busy, wait] = useState(false),
    [hint, show] = useState(false);
  const worker = useRef<Worker | null>(null),
    timeout = useRef<number>(0);
  useEffect(
    () => () => {
      worker.current?.terminate();
      clearTimeout(timeout.current);
    },
    [],
  );
  function execute() {
    const w = new Worker(new URL("./query.worker.ts", import.meta.url));
    worker.current = w;
    wait(true);
    display(undefined);
    function end(v: Output) {
      clearTimeout(timeout.current);
      w.terminate();
      wait(false);
      display(v);
    }
    w.onmessage = (e) => end(e.data);
    w.onerror = () => end({ columns: [], rows: [], error: "SQL engine failed to load." });
    timeout.current = window.setTimeout(
      () => end({ columns: [], rows: [], error: "Time limit exceeded." }),
      6000,
    );
    w.postMessage(query);
  }
  return (
    <section className="sz-box">
      <small>SQLite · Isolated in your browser · Up to 50 rows</small>
      <h2>SQL playground</h2>
      <pre>pilots(id, name, team, xp){"\n"}solves(pilot_id, topic)</pre>
      <select
        value={task}
        aria-label="SQL mission"
        disabled={busy}
        onChange={(e) => {
          pick(+e.target.value);
          show(false);
          display(undefined);
        }}
      >
        {tasks.map((_, i) => (
          <option key={i} value={i}>
            Mission {i + 1}
          </option>
        ))}
      </select>
      <p>{tasks[task][0]}</p>
      <Editor
        lang="sql"
        value={query}
        change={(v) => {
          set(v);
          display(undefined);
        }}
      />
      <div className="sz-row">
        <button className="sz-primary" disabled={busy} onClick={execute}>
          {busy ? "Running…" : "Run SQL"}
        </button>
        <button onClick={() => show(!hint)}>Toggle solution</button>
      </div>
      {hint && <pre>{tasks[task][1]}</pre>}
      {out &&
        (out.error ? (
          <p role="alert">{out.error}</p>
        ) : (
          <>
            <h3>
              {out.rows.map((r) => r.join(",")).join("|") === tasks[task][2]
                ? "Result matches"
                : "Query result"}{" "}
              · {out.rows.length} rows
            </h3>
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    {out.columns.map((c, i) => (
                      <th key={i}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {out.rows.map((r, i) => (
                    <tr key={i}>
                      {r.map((c, j) => (
                        <td key={j}>{c}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ))}
    </section>
  );
}
function Trace({ mode }: { mode: string }) {
  const [data, set] = useState([7, 4, 9, 3, 8, 5, 6]),
    [entry, type] = useState(5),
    [step, move] = useState(0),
    [play, start] = useState(false);
  const frames = [data];
  const notes = ["Initial order"];
  const a = data.slice();
  function frame(note: string) {
    frames.push(a.slice());
    notes.push(note);
  }
  const sort = mode.includes("sort");
  if (mode === "Bubble sort") {
    for (let j = a.length - 1; j > 0; j--)
      for (let i = 0; i < j; i++) {
        if (a[i] > a[i + 1]) {
          [a[i], a[i + 1]] = [a[i + 1], a[i]];
          frame(`Swap neighbours at ${i} and ${i + 1}.`);
        }
      }
  }
  if (mode === "Selection sort") {
    for (let i = 0; i < a.length - 1; i++) {
      const j = a.indexOf(Math.min(...a.slice(i)), i);
      [a[i], a[j]] = [a[j], a[i]];
      frame(`Move the smallest remaining value into slot ${i}.`);
    }
  }
  if (mode === "Insertion sort") {
    for (let i = 1; i < a.length; i++) {
      const [v] = a.splice(i, 1);
      const j = a.slice(0, i).findIndex((x) => x > v);
      a.splice(j < 0 ? i : j, 0, v);
      frame(`Insert ${v} in the sorted prefix.`);
    }
  }
  const last = frames.length - 1;
  useEffect(() => {
    if (!play || step >= last) return;
    const t = setTimeout(() => move((s) => s + 1), 550);
    return () => clearTimeout(t);
  }, [step, play, last]);
  return (
    <section className="sz-box">
      <h2>{mode}</h2>
      <p>
        {sort
          ? "Follow each change in the array."
          : mode === "Stack"
            ? "Push and pop at the right edge. Last in, first out."
            : "Enqueue on the right. Dequeue on the left. First in, first out."}
      </p>
      <div className="sz-bars">
        {frames[step].map((n, i) => (
          <div style={{ height: 16 + 9 * n + "%" }} key={i}>
            {n}
          </div>
        ))}
      </div>
      <pre>{JSON.stringify(frames[step])}</pre>
      {sort ? (
        <>
          <p>
            Step {step}/{last} · {notes[step]}
          </p>
          <div className="sz-row">
            <button
              onClick={() => {
                start(false);
                move(0);
                set(data.map(() => 1 + Math.floor(Math.random() * 9)));
              }}
            >
              Shuffle
            </button>
            <button
              disabled={!step}
              onClick={() => {
                start(false);
                move(step - 1);
              }}
            >
              Back
            </button>
            <button
              onClick={() => {
                if (step === last) {
                  move(0);
                  start(true);
                } else start(!play);
              }}
            >
              {step === last ? "Replay" : play ? "Pause" : "Animate"}
            </button>
            <button
              disabled={step === last}
              onClick={() => {
                start(false);
                move(step + 1);
              }}
            >
              Step
            </button>
          </div>
        </>
      ) : (
        <div className="sz-row">
          <select
            aria-label="Insert value"
            value={entry}
            onChange={(e) => type(+e.target.value)}
          >
            {Array.from({ length: 9 }, (_, i) => (
              <option key={i}>{i + 1}</option>
            ))}
          </select>
          <button disabled={data.length >= 10} onClick={() => set([...data, entry])}>
            {mode === "Stack" ? "Push" : "Enqueue"}
          </button>
          <button
            disabled={!data.length}
            onClick={() => set(mode === "Stack" ? data.slice(0, -1) : data.slice(1))}
          >
            {mode === "Stack" ? "Pop" : "Dequeue"}
          </button>
          <button onClick={() => set([])}>Clear</button>
        </div>
      )}
    </section>
  );
}
export default function Labs() {
  const [mode, pick] = useState("SQL");
  return (
    <>
      <div className="sz-row">
        {["SQL", "Bubble sort", "Insertion sort", "Selection sort", "Stack", "Queue"].map(
          (m) => (
            <button aria-pressed={mode === m} key={m} onClick={() => pick(m)}>
              {m}
            </button>
          ),
        )}
      </div>
      {mode === "SQL" ? <Sql /> : <Trace mode={mode} key={mode} />}
    </>
  );
}
