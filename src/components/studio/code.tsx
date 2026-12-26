"use client";
import { TestPanel } from "./test-panel";
import { CodeLayout } from "./code-layout";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Bookmark, CheckCircle2, ChevronRight, Play, Send } from "lucide-react";
import {
  languages,
  input as caseSchema,
  starters,
  tiers,
  xp,
  type Language,
  type Problem,
  type Verdict,
} from "@/lib/studio/common";
import type { StudioData } from "@/lib/db/queries/studio";
import { send, useCommand } from "./request";
export const Editor = dynamic(() => import("./editor"), {
  ssr: false,
  loading: () => <p>Loading editor…</p>,
});
export function Catalog({ d }: { d: StudioData }) {
  const [q, search] = useState(""),
    [level, tier] = useState(0),
    [filter, select] = useState("All"),
    [topic, pick] = useState(""),
    [limit, more] = useState(40);
  const savedOnly = d.view === "saved";
  const rows = d.catalog.filter(
    (p) =>
      (!savedOnly || d.stars.includes(p.slug)) &&
      (!level || level === p.level) &&
      (!topic || p.topic === topic) &&
      (p.name + " " + p.topic + " " + p.slug).toLowerCase().includes(q.trim().toLowerCase()) &&
      (filter === "All" ||
        (filter === "Originals" && !p.variant) ||
        (filter === "Remixes" && p.variant) ||
        (filter === "Solved" && d.solved.includes(p.slug)) ||
        (filter === "Unsolved" && !d.solved.includes(p.slug)) ||
        (filter === "Saved" && d.stars.includes(p.slug))),
  );
  return (
    <>
      <div className="sz-row">
        <Link href={savedOnly ? "/studio/code" : "/studio/saved"} className="sz-primary">
          <Bookmark size={16} />
          {savedOnly ? "All challenges" : "Saved (" + d.stars.length + ")"}
        </Link>
        {["All tiers", ...tiers].map((name, i) => (
          <button key={name} onClick={() => tier(i)} aria-pressed={level === i}>
            {name}
          </button>
        ))}
      </div>
      <section className="sz-box">
        <div className="sz-row">
          <input
            placeholder="Search challenges"
            aria-label="Search challenges"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <select aria-label="Topic" value={topic} onChange={(e) => pick(e.target.value)}>
            <option value="">All topics</option>
            {Array.from(new Set(d.catalog.map((p) => p.topic)))
              .sort()
              .map((t) => (
                <option key={t}>{t}</option>
              ))}
          </select>
          <select aria-label="Progress" value={filter} onChange={(e) => select(e.target.value)}>
            {["All", "Originals", "Remixes", "Solved", "Unsolved", "Saved"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <p>
          {savedOnly ? (
            rows.length + " saved challenges"
          ) : (
            <>
              {rows.length} challenges · {d.catalog.filter((p) => !p.variant).length} originals
              plus {d.catalog.filter((p) => p.variant).length} remixes across all tiers
            </>
          )}
        </p>
        {rows.slice(0, limit).map((p) => (
          <Link
            key={p.slug}
            className="sz-item"
            prefetch={false}
            href={"/studio/code/" + p.slug}
          >
            <small>{p.slug.slice(1).padStart(3, "0")}</small>
            <div>
              <b>{p.name}</b>
              <small>
                {p.topic}
                {p.variant ? " · Remix" : ""}
              </small>
            </div>
            {d.solved.includes(p.slug) && <CheckCircle2 size={16} aria-label="Solved" />}
            {d.stars.includes(p.slug) && <Bookmark size={16} aria-label="Saved" />}
            <span data-tier={p.level}>{tiers[p.level - 1]}</span>
            <ChevronRight size={15} />
          </Link>
        ))}
        {limit < rows.length && (
          <button onClick={() => more(limit + 40)}>
            Show more · {rows.length - limit} remaining
          </button>
        )}
        {!rows.length && (
          <p>
            {savedOnly && !d.stars.length
              ? "Open a challenge and select Save to keep it here."
              : "Try a different tier or clear your filters."}
          </p>
        )}
      </section>
    </>
  );
}
export function Workspace({ d, p }: { d: StudioData; p: Problem }) {
  const router = useRouter();
  const [lang, pick] = useState<Language>("javascript"),
    [code, write] = useState(starters.javascript),
    [custom, change] = useState(() => p.examples.map((e) => JSON.stringify(e.input))),
    [active, selectCase] = useState(0),
    [results, showResults] = useState(false),
    [invalid, warn] = useState(""),
    [hint, show] = useState(""),
    [result, set] = useState<Verdict & { points: number }>(),
    [saved, star] = useState(d.stars.includes(p.slug));
  const { run, busy, error } = useCommand();
  const key = (l: Language) => ["sz-draft", d.id, p.slug, l].join(":");
  useEffect(() => {
    try {
      const draft = localStorage.getItem(["sz-draft", d.id, p.slug, "javascript"].join(":"));
      if (draft !== null) queueMicrotask(() => write(draft));
    } catch {}
  }, [d.id, p.slug]);
  function save(value: string, l = lang) {
    write(value);
    try {
      localStorage.setItem(key(l), value);
    } catch {}
  }
  function choose(l: Language) {
    pick(l);
    set(undefined);
    let value = starters[l];
    try {
      value = localStorage.getItem(key(l)) ?? value;
    } catch {}
    write(value);
  }
  function test(action: "run" | "submit") {
    run(async () => {
      set(undefined);
      warn("");
      const inputs: number[][] = [];
      if (action === "run") {
        for (const [i, text] of custom.entries()) {
          try {
            inputs.push(caseSchema.parse(JSON.parse(text)));
          } catch {
            selectCase(i);
            showResults(false);
            warn(
              "Case " +
                (i + 1) +
                " needs a JSON array of 1–80 integers from -100 to 100, like [4, -2, 8].",
            );
            return;
          }
        }
      }
      showResults(true);
      const v = await send<Verdict & { points: number }>({
        action,
        slug: p.slug,
        source: code,
        language: lang,
        inputs: action === "run" ? inputs : undefined,
      });
      set(v);
      if (action === "submit") router.refresh();
    });
  }
  return (
    <>
      <div className="sz-row">
        <Link className="sz-link" href="/studio/code">
          ← Challenges
        </Link>
        <span data-tier={p.level}>
          {tiers[p.level - 1]} · {xp[p.level - 1]} XP
        </span>
        <button
          disabled={busy}
          aria-pressed={saved}
          onClick={() =>
            run(async () => {
              await send({ action: "bookmark", slug: p.slug, on: !saved });
              star(!saved);
              router.refresh();
            })
          }
        >
          <Bookmark size={16} />
          {saved ? "Saved" : "Save"}
        </button>
        <Link className="sz-link" href="/studio/saved">
          View saved
        </Link>
      </div>
      <CodeLayout
        question={
          <>
            <small>
              {p.topic} · {p.variant ? "Remix" : "Original"}
            </small>
            <h2>{p.name}</h2>
            <p>{p.prompt}</p>
            <p>
              Input <code>a</code> has 1–80 integers from −100 to 100. Indices start at 0.
              Return one integer.
            </p>
            {p.examples.map((e, i) => (
              <pre key={i}>
                {JSON.stringify(e.input)} → {e.expected}
              </pre>
            ))}
            <button
              disabled={busy}
              onClick={() =>
                run(async () =>
                  show((await send<{ hint: string }>({ action: "hint", slug: p.slug })).hint),
                )
              }
            >
              Reveal hint
            </button>
            {hint && <p>{hint}</p>}
            <h3>Recent submissions</h3>
            {!d.history.length && <p>Submit to save your first solution.</p>}
            {d.history.map((h, i) => (
              <details key={i}>
                <summary>
                  {h.verdict} · {h.passed}/{h.total} · {h.language}
                </summary>
                <p>
                  {h.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC · {h.ms} ms
                </p>
                <pre>{h.source}</pre>
                <button
                  onClick={() => {
                    const l = h.language as Language;
                    pick(l);
                    save(h.source, l);
                    set(undefined);
                  }}
                >
                  Restore code
                </button>
              </details>
            ))}
          </>
        }
      >
        <div className="sz-row">
          <select
            aria-label="Programming language"
            disabled={busy}
            value={lang}
            onChange={(e) => choose(e.target.value as Language)}
          >
            {languages.map((l) => (
              <option key={l} value={l} disabled={!d.remote && l !== "javascript"}>
                {l}
                {!d.remote && l !== "javascript" ? " · offline" : ""}
              </option>
            ))}
          </select>
          <button
            onClick={() => {
              if (confirm("Replace this draft with the starter code?")) save(starters[lang]);
            }}
          >
            Reset
          </button>
        </div>
        {lang !== "javascript" && (
          <p>
            Run and Submit send your code to the configured Judge0 server. Keep the input
            driver.
          </p>
        )}
        <TestPanel
          results={results}
          showResults={showResults}
          editor={
            <Editor
              lang={lang}
              value={code}
              change={(s) => {
                save(s);
                set(undefined);
              }}
            />
          }
          actions={
            <div className="sz-row">
              <button disabled={busy} onClick={() => test("run")}>
                <Play size={15} />
                Run
              </button>
              <button disabled={busy} className="sz-primary" onClick={() => test("submit")}>
                <Send size={15} />
                Submit
              </button>
            </div>
          }
          verdict={result?.verdict ?? (error ? "Error" : busy ? "Running" : undefined)}
        >
          {!results ? (
            <div className="sz-cases">
              <div className="sz-case-list">
                {custom.map((_, i) => (
                  <button
                    key={i}
                    aria-pressed={active === i}
                    onClick={() => {
                      selectCase(i);
                      warn("");
                    }}
                  >
                    Case {i + 1}
                  </button>
                ))}
                <button
                  disabled={busy || custom.length >= 10}
                  aria-label="Add test case"
                  title="Add test case"
                  onClick={() => {
                    selectCase(custom.length);
                    change([...custom, ""]);
                    set(undefined);
                    warn("");
                  }}
                >
                  + Add
                </button>
              </div>
              <div className="sz-case-entry">
                <input
                  key={active}
                  aria-label="Custom input"
                  placeholder="[4, -2, 8]"
                  maxLength={1000}
                  disabled={busy}
                  value={custom[active]}
                  onChange={(e) => {
                    change(custom.map((v, i) => (i === active ? e.target.value : v)));
                    warn("");
                    set(undefined);
                  }}
                />
                <button
                  disabled={busy || custom.length === 1}
                  aria-label="Remove selected case"
                  onClick={() => {
                    change(custom.filter((_, i) => i !== active));
                    selectCase(Math.max(0, active - 1));
                    set(undefined);
                    warn("");
                  }}
                >
                  Remove
                </button>
              </div>
              {invalid && <p role="alert">{invalid}</p>}
              <small>
                Run checks all {custom.length} {custom.length === 1 ? "case" : "cases"} (max
                10). Submit uses the original examples and hidden tests.
              </small>
            </div>
          ) : (
            <div aria-live="polite">
              {!busy && !error && !result && (
                <p>Run your cases to compare actual and expected outputs.</p>
              )}
              {busy && "Working…"}
              {error && <p role="alert">{error}</p>}
              {result && (
                <>
                  <h3>
                    {result.verdict} · {result.passed}/{result.total}
                  </h3>
                  {result.verdict === "Accepted" && (
                    <Link href="/studio/campaign" className="sz-link">
                      View campaign progress →
                    </Link>
                  )}
                  <p>
                    {result.ms} ms elapsed · +{result.points} XP{" "}
                    {result.memory ? `· ${result.memory} KiB` : ""}
                  </p>
                  {result.detail && <pre>{result.detail}</pre>}
                  {result.cases.map((v, i) => (
                    <div className="sz-case-result" key={i}>
                      <b data-pass={v.actual === v.expected}>
                        Case {i + 1} ·{" "}
                        {v.actual === null
                          ? "No output"
                          : v.actual === v.expected
                            ? "Passed"
                            : "Failed"}
                      </b>
                      <code>Input {JSON.stringify(v.input)}</code>
                      <code>
                        Output {v.actual ?? "—"} · Expected {v.expected}
                      </code>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </TestPanel>
      </CodeLayout>
    </>
  );
}
