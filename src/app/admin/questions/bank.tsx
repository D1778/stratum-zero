"use client";
import { useState, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Upload,
  Search,
  Eye,
  Pencil,
  X,
  Archive,
  Check,
  FileJson,
  ChevronRight,
  ChevronLeft,
  Code2,
  Bug,
  ListChecks,
  BookOpen,
} from "lucide-react";
import { categories, types, statuses, languages, type Question } from "@/lib/game/question";
import { levels } from "@/lib/game/levels";
import type { reviewQuestions } from "@/lib/db/queries/questions";
import { QuestionCard } from "@/components/arena/question-card";
import { playerQuestion } from "@/lib/game/check-answer";
type Diff = Awaited<ReturnType<typeof reviewQuestions>>;
const names: Record<string, string> = {
  tech_gk: "Tech GK",
  current_affairs: "Current affairs",
  concepts: "Concepts",
  debug: "Debug",
  case_study: "Case study",
  output_prediction: "Predict the output",
  output: "Output",
  mcq: "Multiple choice",
  debugging: "Debugging",
  draft: "Draft",
  published: "Published",
  retired: "Retired",
};
const icons = {
  mcq: ListChecks,
  output_prediction: Code2,
  case_study: BookOpen,
  debugging: Bug,
};
const endpoint = "/api/admin/questions";
async function send<T>(method: string, body: unknown): Promise<T> {
  const res = await fetch(endpoint, {
    method,
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error || "Please refresh and try again.");
  return data;
}
function Filter({
  label,
  values,
  value,
  onChange,
}: {
  label: string;
  values: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">All {label.toLowerCase()}</option>
      {values.map((v) => (
        <option key={v} value={v}>
          {names[v] ?? v}
        </option>
      ))}
    </select>
  );
}
const size = 10;
export function Bank({ initial }: { initial: Question[] }) {
  const [filters, setFilters] = useState({
    search: "",
    type: "",
    level: "",
    category: "",
    status: "",
  });
  const [page, setPage] = useState(0);
  const [notice, setNotice] = useState("");
  const [current, setCurrent] = useState<Question | null>(null);
  const [mode, setMode] = useState<"preview" | "edit" | "import">("preview");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [diff, setDiff] = useState<Diff | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  function filter(key: keyof typeof filters, value: string) {
    setFilters({ ...filters, [key]: value });
    setPage(0);
    setNotice("");
  }
  function open(m: typeof mode, q: Question | null = null) {
    setMode(m);
    setCurrent(q);
    setDiff(null);
    setError("");
    setNotice("");
    dialog.current?.showModal();
    if (dialog.current) dialog.current.scrollTop = 0;
  }
  const rows = initial.filter(
    (q) =>
      (!filters.type || filters.type === q.type) &&
      (!filters.category || filters.category === q.category) &&
      (!filters.level || filters.level === String(q.level)) &&
      (!filters.status || filters.status === q.status) &&
      [q.id, q.prompt, q.scenario, q.code?.source, ...q.tags]
        .join(" ")
        .toLowerCase()
        .includes(filters.search.trim().toLowerCase()),
  );
  const pages = Math.max(1, Math.ceil(rows.length / size)),
    index = Math.min(page, pages - 1),
    offset = index * size;
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed.");
      dialog.current?.scrollTo(0, 0);
    } finally {
      setBusy(false);
    }
  }
  function finish(message: string) {
    dialog.current?.close();
    setNotice(message);
    setCurrent(null);
    setDiff(null);
    router.refresh();
  }
  function save(question: Question) {
    void run(async () => {
      await send("PATCH", { previous: current, question });
      finish("Question saved as " + question.status + ".");
    });
  }
  const updates = diff?.changes.filter((c) => c.kind !== "unchanged") ?? [];
  return (
    <main className="bank">
      <Link href="/play" className="bank-back">
        <ArrowLeft size={16} />
        Back to play
      </Link>
      <div className="bank-title">
        <div>
          <div className="eyebrow">Admin</div>
          <h1>Question bank</h1>
        </div>
        <button className="button primary" onClick={() => open("import")}>
          <Upload size={17} /> Import JSON
        </button>
      </div>
      <nav aria-label="Question status">
        {["", "published", "draft", "retired"].map((s) => (
          <button
            key={s}
            aria-pressed={filters.status === s}
            onClick={() => filter("status", s)}
          >
            {names[s] ?? "All questions"}{" "}
            <span>{s ? initial.filter((q) => q.status === s).length : initial.length}</span>
          </button>
        ))}
      </nav>
      <section className="bank-tools">
        <label className="bank-search">
          <Search size={18} />
          <input
            aria-label="Search questions"
            type="search"
            value={filters.search}
            onChange={(e) => filter("search", e.target.value)}
            placeholder="Search questions, code or tags"
          />
        </label>
        <select
          aria-label="Levels"
          value={filters.level}
          onChange={(e) => filter("level", e.target.value)}
        >
          <option value="">All levels</option>
          {levels.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name} · {l.difficulty}
            </option>
          ))}
        </select>
        <Filter
          label="Types"
          value={filters.type}
          values={types}
          onChange={(v) => filter("type", v)}
        />
        <Filter
          label="Categories"
          value={filters.category}
          values={categories}
          onChange={(v) => filter("category", v)}
        />
      </section>
      <p role="status" className="saved">
        {notice}
      </p>
      <div className="bank-list">
        <table>
          <thead>
            <tr>
              {["Question", "Level", "Category", "Status", "Actions"].map((s) => (
                <th key={s}>{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(offset, offset + size).map((q) => {
              const Icon = icons[q.type],
                l = levels[q.level - 1];
              return (
                <tr key={q.id}>
                  <td>
                    <button className="row-title" onClick={() => open("preview", q)}>
                      <span className={"kind k" + q.level}>
                        <Icon size={19} />
                      </span>
                      <span>
                        <strong>{q.prompt}</strong>
                        <small>
                          {names[q.type]} · {q.code?.language ?? q.tags[0] ?? q.id}
                        </small>
                      </span>
                    </button>
                  </td>
                  <td>
                    <span className={"k" + q.level}>{l.name}</span>{" "}
                    <small>{l.difficulty}</small>
                  </td>
                  <td>{names[q.category]}</td>
                  <td>
                    <span className={"state " + q.status}>{names[q.status]}</span>
                  </td>
                  <td>
                    <div className="toolset">
                      <button
                        aria-label={"Preview " + q.id}
                        title="Preview"
                        onClick={() => open("preview", q)}
                      >
                        <Eye size={18} />
                      </button>
                      <button
                        aria-label={"Edit " + q.id}
                        title="Edit"
                        onClick={() => open("edit", q)}
                      >
                        <Pencil size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && (
          <div className="empty">
            No questions match these filters.{" "}
            <button
              onClick={() => {
                setFilters({ search: "", level: "", type: "", status: "", category: "" });
                setPage(0);
              }}
            >
              Clear filters
            </button>
          </div>
        )}
        <footer>
          <span>
            {rows.length ? offset + 1 : 0}–{Math.min(offset + size, rows.length)} of{" "}
            {rows.length} questions
          </span>
          <div className="toolset">
            <button
              aria-label="Previous page"
              disabled={!index}
              onClick={() => setPage(index - 1)}
            >
              <ChevronLeft size={18} />
            </button>
            {index} / {pages}
            <button
              aria-label="Next page"
              disabled={index === pages - 1}
              onClick={() => setPage(index + 1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </footer>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="panel-title"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => {
          setCurrent(null);
          setDiff(null);
        }}
      >
        <div className="dialog-head">
          <h2 id="panel-title">
            {
              { preview: "Player preview", edit: "Edit question", import: "Import questions" }[
                mode
              ]
            }
          </h2>
          <button aria-label="Close" disabled={busy} onClick={() => dialog.current?.close()}>
            <X size={22} />
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {mode === "preview" && current && (
          <>
            <div className="eyebrow">
              {levels[current.level - 1].name} · {levels[current.level - 1].difficulty} /{" "}
              {names[current.category]}
            </div>
            <QuestionCard
              question={playerQuestion(current, [0, 1, 2, 3])}
              correct={current.answer}
            />
            <div className="feedback">
              <h3>Explanation</h3>
              {current.explanation}
              {current.hint && <p>Hint · {current.hint}</p>}
            </div>
            {current.asOf && (
              <p>
                As of {current.asOf} · Expires {current.expiresAt}
              </p>
            )}
            <div className="bank-actions">
              <button className="button" disabled={busy} onClick={() => open("edit", current)}>
                <Pencil size={15} />
                Edit
              </button>
              {current.status !== "retired" && (
                <button
                  className="button"
                  disabled={busy}
                  onClick={() => save({ ...current, status: "retired" })}
                >
                  <Archive size={16} />
                  Retire
                </button>
              )}
              {current.status !== "published" && (
                <button
                  className="button primary"
                  disabled={busy}
                  onClick={() => save({ ...current, status: "published" })}
                >
                  <Check size={16} />
                  Publish
                </button>
              )}
            </div>
          </>
        )}
        {mode === "edit" && current && (
          <Editor key={current.id} q={current} busy={busy} save={save} />
        )}
        {mode === "import" && (
          <div className="importer">
            <p>
              Select a JSON array of up to 300 questions. Review additions and edits before
              saving.
            </p>
            <label className="upload">
              <FileJson size={28} />
              Choose JSON file
              <input
                type="file"
                accept=".json,application/json"
                disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  setDiff(null);
                  if (!file || busy) return;
                  void run(async () => {
                    if (file.size > 1900000) throw Error("Choose a JSON pack under 1.9 MB.");
                    const pack: unknown = JSON.parse(await file.text());
                    const reviewed = await send<Diff>("POST", { action: "preview", pack });
                    setError("");
                    setDiff(reviewed);
                  });
                }}
              />
            </label>
            {diff && (
              <>
                <h3>Review changes</h3>
                <p>
                  {updates.filter((c) => c.kind === "new").length} new ·{" "}
                  {updates.filter((c) => c.kind === "update").length} updated ·{" "}
                  {diff.changes.length - updates.length} unchanged
                </p>
                {updates.map((c) => (
                  <details key={c.id}>
                    <summary>
                      {c.kind} · {c.id}
                    </summary>
                    {c.changed.map((k) => (
                      <section key={k}>
                        <strong>{k}</strong>
                        {c.before && <pre>− {JSON.stringify(c.before[k]) ?? "Empty"}</pre>}
                        <pre>+ {JSON.stringify(c.after[k]) ?? "Empty"}</pre>
                      </section>
                    ))}
                  </details>
                ))}
                <button
                  className="button primary"
                  disabled={busy || !updates.length}
                  onClick={() =>
                    void run(async () => {
                      await send("POST", {
                        action: "apply",
                        pack: diff.changes.map((c) => c.after),
                        token: diff.token,
                      });
                      finish("Import complete. Saved " + updates.length + " questions.");
                    })
                  }
                >
                  Apply changes <ArrowRight size={17} />
                </button>
              </>
            )}
          </div>
        )}
        {busy && <p role="status">Working…</p>}
      </dialog>
    </main>
  );
}
function Field({ title, children }: { title: string; children: ReactNode }) {
  return (
    <label>
      {title}
      {children}
    </label>
  );
}
function Editor({
  q,
  busy,
  save,
}: {
  q: Question;
  busy: boolean;
  save: (q: Question) => void;
}) {
  const [draft, set] = useState(q);
  return (
    <form
      className="editor"
      onSubmit={(e) => {
        e.preventDefault();
        save(draft);
      }}
    >
      <small>
        {q.id} · {names[q.type]}
      </small>
      <div className="split">
        <Field title="Level">
          <select
            value={draft.level}
            onChange={(e) =>
              set({ ...draft, level: Number(e.target.value) as Question["level"] })
            }
          >
            {levels.map((l) => (
              <option value={l.id} key={l.id}>
                {l.name} · {l.difficulty}
              </option>
            ))}
          </select>
        </Field>
        <Field title="Status">
          <select
            value={draft.status}
            onChange={(e) => set({ ...draft, status: e.target.value as Question["status"] })}
          >
            {statuses.map((s) => (
              <option key={s} value={s}>
                {names[s]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {q.type === "mcq" && (
        <Field title="Category">
          <select
            value={draft.category}
            onChange={(e) =>
              set({
                ...draft,
                category: e.target.value as Question["category"],
                asOf: undefined,
                expiresAt: undefined,
              })
            }
          >
            {["tech_gk", "concepts", "current_affairs"].map((s) => (
              <option key={s} value={s}>
                {names[s]}
              </option>
            ))}
          </select>
        </Field>
      )}
      {draft.category === "current_affairs" && (
        <div className="split">
          {(["asOf", "expiresAt"] as const).map((k) => (
            <Field key={k} title={k === "asOf" ? "As of" : "Expires"}>
              <input
                type="date"
                required={k === "asOf"}
                value={draft[k] ?? ""}
                onChange={(e) => set({ ...draft, [k]: e.target.value || undefined })}
              />
            </Field>
          ))}
        </div>
      )}
      <Field title="Prompt">
        <textarea
          required
          value={draft.prompt}
          onChange={(e) => set({ ...draft, prompt: e.target.value })}
        />
      </Field>
      {q.scenario && (
        <Field title="Scenario">
          <textarea
            required
            rows={7}
            value={draft.scenario}
            onChange={(e) => set({ ...draft, scenario: e.target.value })}
          />
        </Field>
      )}
      {draft.code && (
        <>
          <Field title="Language">
            <select
              value={draft.code.language}
              onChange={(e) =>
                set({
                  ...draft,
                  code: {
                    language: e.target.value as (typeof languages)[number],
                    source: draft.code!.source,
                  },
                })
              }
            >
              {languages.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field title="Code">
            <textarea
              className="source"
              rows={6}
              required
              value={draft.code.source}
              onChange={(e) =>
                set({ ...draft, code: { ...draft.code!, source: e.target.value } })
              }
            />
          </Field>
        </>
      )}
      {draft.options ? (
        <fieldset>
          <legend>Options · select the correct answer</legend>
          {draft.options.map((o, i) => (
            <div className="opt" key={i}>
              <input
                type="radio"
                name="answer"
                aria-label={"Correct option " + (i + 1)}
                checked={"optionIndex" in draft.answer && draft.answer.optionIndex === i}
                onChange={() => set({ ...draft, answer: { optionIndex: i } })}
              />
              <input
                required
                aria-label={"Option " + (i + 1)}
                value={o}
                onChange={(e) =>
                  set({
                    ...draft,
                    options: draft.options!.map((v, j) => (j === i ? e.target.value : v)),
                  })
                }
              />
            </div>
          ))}
        </fieldset>
      ) : (
        <Field title="Buggy line">
          <input
            required
            type="number"
            min="1"
            max="15"
            value={"line" in draft.answer ? draft.answer.line : ""}
            onChange={(e) => set({ ...draft, answer: { line: Number(e.target.value) } })}
          />
        </Field>
      )}
      <Field title="Explanation">
        <textarea
          required
          value={draft.explanation}
          onChange={(e) => set({ ...draft, explanation: e.target.value })}
        />
      </Field>
      <Field title="Hint">
        <textarea
          value={draft.hint ?? ""}
          onChange={(e) => set({ ...draft, hint: e.target.value || undefined })}
        />
      </Field>
      <Field title="Tags (comma separated)">
        <input
          defaultValue={q.tags.join(", ")}
          onChange={(e) =>
            set({
              ...draft,
              tags: e.target.value
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean),
            })
          }
        />
      </Field>
      <button className="button primary" disabled={busy}>
        Save changes
      </button>
    </form>
  );
}
