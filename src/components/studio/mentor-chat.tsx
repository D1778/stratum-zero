"use client";
import { useEffect, useRef, useState } from "react";
import { Bot, ArrowUp, RotateCcw } from "lucide-react";
import type { CoachTurn } from "@/lib/studio/coach";
import { send, useCommand } from "./request";

type Summary = { id: string; title: string; updatedAt: string };
export function MentorChat({ initial, online }: { initial: Summary[]; online: boolean }) {
  const [history, setHistory] = useState(initial);
  const [active, select] = useState("");
  const [turns, setTurns] = useState<CoachTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState("");
  const { run, busy, error } = useCommand();
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [pending, turns]);
  function switchChat(id: string) {
    if (busy || (draft.trim() && !window.confirm("Discard your unsent message?"))) return;
    void run(async () => {
      const data = id
        ? await send<{ turns: CoachTurn[] }>({ action: "openChat", id })
        : { turns: [] };
      setTurns(data.turns);
      select(id);
      setDraft("");
    });
  }
  function remove() {
    if (
      !active ||
      busy ||
      !window.confirm("Delete this conversation and its messages permanently?")
    )
      return;
    void run(async () => {
      await send({ action: "deleteChat", id: active, revision: turns.length });
      setHistory((items) => items.filter((c) => c.id !== active));
      select("");
      setTurns([]);
    });
  }
  function submit() {
    const question = draft.trim();
    if (!online || !question || busy) return;
    setPending(question);
    setDraft("");
    input.current?.focus();
    void run(async () => {
      try {
        const { answer, chat } = await send<{ answer: string; chat: Summary }>({
          action: "coach",
          body: question,
          thread: active ? { id: active, revision: turns.length } : undefined,
        });
        select(chat.id);
        setHistory((items) => [chat, ...items.filter((c) => c.id !== chat.id)]);
        setTurns((old) => [...old, { question, answer }]);
      } catch (e) {
        setDraft(question);
        throw e;
      } finally {
        setPending("");
      }
    });
  }
  return (
    <section className="sz-box mentor-chat" aria-label="Mentor chat">
      <header>
        <h2>
          <Bot aria-hidden /> AI Mentor
        </h2>
        <button disabled={busy} onClick={() => switchChat("")}>
          <RotateCcw size={15} aria-hidden /> New chat
        </button>
      </header>
      <div className="chat-history">
        <label htmlFor="mentor-history">Chat history</label>
        <select
          id="mentor-history"
          disabled={busy || !history.length}
          value={active}
          onChange={(e) => switchChat(e.target.value)}
        >
          <option value="">
            {history.length ? "Resume a conversation" : "No saved chats yet"}
          </option>
          {history.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title} · {new Date(c.updatedAt).toISOString().slice(0, 16).replace("T", " ")}{" "}
              UTC
            </option>
          ))}
        </select>
        {active && (
          <button disabled={busy} onClick={remove}>
            Delete chat
          </button>
        )}
      </div>
      {!online && (
        <p>
          Gemini is offline. You can still read saved chats and use the practice recommendations
          below.
        </p>
      )}
      <div className="mentor-log" role="log" aria-label="Conversation" ref={log}>
        <div className="mentor-reply">
          What are you working on? Ask me for a hint, an example or a practice exercise.
        </div>
        {online && !turns.length && !busy && (
          <div className="mentor-prompts">
            {[
              "Explain recursion with an example",
              "Give me a Python exercise",
              "Help me understand Big O",
            ].map((prompt) => (
              <button
                key={prompt}
                onClick={() => {
                  setDraft(prompt);
                  input.current?.focus();
                }}
              >
                {prompt}
              </button>
            ))}
          </div>
        )}
        {turns.map(({ question, answer }, i) => (
          <div className="mentor-turn" key={i}>
            <div className="mentor-question">
              <strong>You</strong>
              {question}
            </div>
            <div className="mentor-reply">
              <strong>AI Mentor</strong>
              {answer.split(/```/).map((part, j) =>
                j % 2 ? (
                  <pre key={j}>
                    <code>{part.replace(/^[\w+#.-]*\r?\n/, "").trimEnd()}</code>
                  </pre>
                ) : (
                  <span key={j}>{part}</span>
                ),
              )}
            </div>
          </div>
        ))}
        {pending && (
          <div className="mentor-turn">
            <div className="mentor-question">
              <strong>You</strong>
              {pending}
            </div>
            <div className="mentor-reply">Thinking…</div>
          </div>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {online && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <textarea
            rows={2}
            maxLength={2000}
            ref={input}
            value={draft}
            readOnly={busy}
            aria-label="Message AI Mentor"
            placeholder="Ask a coding question…"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing &&
                matchMedia("(pointer: fine)").matches
              ) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
          />
          <button
            type="submit"
            className="sz-primary"
            disabled={busy || !draft.trim()}
            aria-label="Send message"
          >
            <ArrowUp aria-hidden />
          </button>
        </form>
      )}
      <small>
        Gemini receives your message and up to three previous exchanges. Free-tier chats may
        help improve Google products. Leave out personal data, credentials and confidential
        code. Chats are saved to your account until you delete them.
      </small>
    </section>
  );
}
