"use client";
import { useState, useRef, useEffect } from "react";
import { Trophy, Clock3, Check, Copy } from "lucide-react";
import { send, useCommand } from "./request";
import type { StudioData } from "@/lib/db/queries/studio";
import type { Battle, Format } from "@/lib/studio/match";
import { SportsPlay, Replay } from "./sports";
const modes = {
  classic: "Quiz Battle",
  royale: "Battle Royale",
  typing: "Typing race",
  code: "Code battle",
  debug: "Debug battle",
};
const titles = { quiz: "Quiz Battle", football: "Penalty shootout", cricket: "Super over" };

function Clock({ ms }: { ms: number }) {
  const [left, set] = useState(ms);
  useEffect(() => {
    const end = performance.now() + ms;
    const update = () => set(Math.max(0, end - performance.now()));
    const t = setInterval(update, 150);
    return () => clearInterval(t);
  }, [ms]);
  return (
    <strong role="timer" className={left <= 5000 ? "rush" : ""}>
      <Clock3 size={18} />
      {Math.ceil(left / 1000)}s
    </strong>
  );
}
function Board({ room: r }: { room: Battle }) {
  const count = r.board.filter((p) => !p.left && !p.out);
  return (
    <div className="match-board">
      <div>
        <b>
          <Trophy size={17} /> Match leaderboard
        </b>
        <small>
          {r.round === -1
            ? "Coin toss"
            : r.state === "live"
              ? count.filter((p) => p.ready).length + " / " + count.length + " locked in"
              : "Room only"}
        </small>
      </div>
      {r.board.map((p) => (
        <div key={p.seat} data-me={r.seat === p.seat}>
          <span>{p.left ? "—" : 1 + r.board.findIndex((v) => v.score === p.score)}</span>
          <b>
            {p.name} {p.seat === r.seat && " (you)"}
          </b>
          <small>
            {p.left
              ? "Left"
              : p.out
                ? "Out"
                : r.state === "waiting"
                  ? p.seat === 0
                    ? "Host"
                    : "Joined"
                  : r.state === "finished"
                    ? "Final"
                    : p.ready
                      ? "Locked"
                      : r.kind === "quiz"
                        ? "Playing"
                        : r.round === -1
                          ? r.toss === p.seat
                            ? "Won toss"
                            : "Waiting"
                          : r.attacker === p.seat
                            ? r.kind === "football"
                              ? "Kicker"
                              : "Batter"
                            : r.kind === "football"
                              ? "Keeper"
                              : "Bowler"}
          </small>
          <strong>{p.score}</strong>
        </div>
      ))}
    </div>
  );
}
export function Duel({ d }: { d: StudioData }) {
  const [variant, mode] = useState<keyof typeof modes>("classic"),
    [text, write] = useState(""),
    [feedback, message] = useState("");
  const sports = d.view === "sports";
  const [kind, setKind] = useState<Format>(sports ? "football" : "quiz");
  const [room, show] = useState<Battle>(),
    [code, type] = useState(""),
    [lost, notice] = useState(""),
    [copied, copy] = useState(false);
  const { busy, error, run } = useCommand();
  const version = useRef(0),
    key = "sz-room:" + d.view + ":" + d.id;
  const current = room?.code,
    state = room?.state;
  useEffect(() => {
    const v = version.current;
    const invite = new URLSearchParams(location.search).get("join");
    const saved = sessionStorage.getItem(key);
    if (invite && invite !== saved) {
      queueMicrotask(() => type(invite.toUpperCase()));
      return;
    }
    if (saved)
      send<Battle>({ action: "check", code: saved })
        .then((r) => {
          if (version.current === v && r.state !== "finished") {
            setKind(r.kind);
            show(r);
          }
        })
        .catch(() => {
          if (v === version.current) sessionStorage.removeItem(key);
        });
  }, [key]);
  useEffect(() => {
    if (!current || state === "finished" || busy) return;
    let active = true,
      pending = false;
    const v = version.current;
    async function poll() {
      if (document.hidden || pending) return;
      pending = true;
      try {
        const r = await send<Battle>({ action: "check", code: current });
        if (active && v === version.current) {
          show(r);
          notice("");
        }
      } catch (e) {
        if (active && v === version.current)
          notice(e instanceof Error ? e.message : "Reconnecting…");
      } finally {
        pending = false;
      }
    }
    const t = setInterval(poll, 1300);
    document.addEventListener("visibilitychange", poll);
    return () => {
      active = false;
      clearInterval(t);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [current, state, busy]);
  function act(action: string, choice?: number) {
    void run(async () => {
      version.current++;
      const r = await send<Battle>({
        action,
        code: current || (action === "join" ? code.trim() : undefined),
        sports,
        variant,
        text: action === "answer" && choice === undefined ? text : undefined,
        kind: action === "join" && sports ? undefined : kind,
        index: room?.round,
        choice,
      });
      if (action === "answer" && choice === undefined && r.state === "live")
        message("Not accepted yet. Check your solution and try again.");
      notice("");
      setKind(r.kind);
      show(r);
      sessionStorage.setItem(key, r.code);
    });
  }
  function leave() {
    if (room?.state === "live" && !confirm("Leave this match? You will forfeit your place."))
      return;
    version.current++;
    if (current && room?.state !== "finished")
      void send({ action: "leave", code: current }).catch(() => {});
    sessionStorage.removeItem(key);
    show(undefined);
    write("");
    message("");
    copy(false);
    type("");
    notice("");
    if (location.search) window.history.replaceState(null, "", location.pathname);
  }
  const r = room;
  return (
    <section className="sz-box sz-duel">
      {!r ? (
        <>
          <small>
            {sports ? "1v1 sports · alternating roles" : "2–8 players · private or quick match"}
          </small>
          {sports && (
            <a className="sz-link" href="/studio/courts">
              Live football, table tennis, carrom and chess →
            </a>
          )}{" "}
          {sports && (
            <div className="sz-row">
              <button aria-pressed={kind === "football"} onClick={() => setKind("football")}>
                Football
              </button>
              <button aria-pressed={kind === "cricket"} onClick={() => setKind("cricket")}>
                Cricket
              </button>
            </div>
          )}
          {!sports && (
            <div className="sz-row">
              {(Object.keys(modes) as (keyof typeof modes)[]).map((k) => (
                <button key={k} aria-pressed={variant === k} onClick={() => mode(k)}>
                  {modes[k]}
                </button>
              ))}
            </div>
          )}
          <h2>{sports ? titles[kind] : modes[variant]}</h2>
          <p>
            {kind === "quiz"
              ? variant === "royale"
                ? "Lowest score drops out each round. Ties eliminate the slowest response. Last player standing wins."
                : variant === "typing"
                  ? "Type the displayed prompt exactly. First correct submission within 60 seconds wins."
                  : variant === "code" || variant === "debug"
                    ? "Race to submit a working JavaScript solve(a) in three minutes. First to pass the judge wins."
                    : "Create a private room for friends or find one opponent. Everyone gets the same question and 25 seconds. One point per correct answer. The next question waits for everyone or the buzzer."
              : kind === "football"
                ? "Five penalties each. The toss winner chooses who shoots first. Swap kicker and goalkeeper after each penalty. A goal earns one point."
                : "Six balls each. The toss winner chooses who bats first. Swap batter and bowler after every ball. Read the pace and pick a line. Match both for six, match the line for four, or an adjacent line for two."}
          </p>
          <p>Scores stay in this room. No sprint points or XP.</p>
          <div className="sz-row">
            <button disabled={busy} className="sz-primary" onClick={() => act("match")}>
              Find opponent
            </button>
            <button disabled={busy} onClick={() => act("private")}>
              Create private room
            </button>
          </div>
          <form
            className="sz-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (code.length === 10 && !busy) act("join");
            }}
          >
            <input
              aria-label="Room code"
              placeholder="Room code"
              maxLength={10}
              value={code}
              onChange={(e) => type(e.target.value.trim().toUpperCase())}
            />
            <button disabled={busy || code.length !== 10}>Join room</button>
          </form>
        </>
      ) : (
        <>
          <div className="match-top">
            <small>
              {r.kind === "quiz" ? modes[r.variant] : titles[r.kind]} · {r.code}
            </small>
            {r.state === "live" && <Clock key={r.round} ms={r.remaining} />}
          </div>
          {r.state === "waiting" && (
            <>
              <h2>{r.mode.includes(":match:") ? "Finding an opponent" : r.code}</h2>
              <p>
                {r.kind === "quiz" && r.mode.includes(":private:")
                  ? "Invite up to seven friends. The host starts the quiz."
                  : "The match starts when the second player joins."}
              </p>
              <div className="sz-row">
                <button
                  onClick={() =>
                    run(async () => {
                      await navigator.clipboard.writeText(
                        location.origin + location.pathname + "?join=" + r.code,
                      );
                      copy(true);
                    })
                  }
                >
                  <Copy size={16} />
                  {copied ? "Copied" : "Copy invite link"}
                </button>
                {r.kind === "quiz" && r.seat === 0 && r.mode.includes(":private:") && (
                  <button
                    className="sz-primary"
                    disabled={busy || r.board.length < 2}
                    onClick={() => act("begin")}
                  >
                    Start match
                  </button>
                )}
              </div>
            </>
          )}
          {r.state === "finished" && <h2 role="status">{r.outcome}</h2>}
          <Board room={r} />
          {r.last && r.kind === "quiz" && (
            <small>
              Q{r.last.round + 1} ·{" "}
              {r.last.plays[r.seat].points
                ? "Correct · +1"
                : r.last.plays[r.seat].shot === undefined
                  ? "Time up"
                  : "Incorrect"}{" "}
              · Answer {r.last.answer}
            </small>
          )}
          {r.kind !== "quiz" && r.last && <Replay key={r.last.round} room={r} />}
          {r.state === "live" && r.round === -1 && (
            <div>
              <h2>
                {r.toss === 0 ? "Heads" : "Tails"} &middot;{" "}
                {r.toss === r.seat
                  ? "You won the toss"
                  : r.board.find((p) => p.seat === r.toss)?.name + " won the toss"}
              </h2>
              {r.toss === r.seat ? (
                <div className="sz-row">
                  <button
                    disabled={busy}
                    className="sz-primary"
                    onClick={() => act("answer", 0)}
                  >
                    {r.kind === "football" ? "Shoot first" : "Bat first"}
                  </button>
                  <button disabled={busy} onClick={() => act("answer", 1)}>
                    {r.kind === "football" ? "Keep goal first" : "Bowl first"}
                  </button>
                </div>
              ) : (
                <p role="status">Waiting for your opponent to choose a role.</p>
              )}
              <small>
                If time runs out, the toss winner {r.kind === "football" ? "shoots" : "bats"}{" "}
                first.
              </small>
            </div>
          )}
          {r.state === "live" && r.round >= 0 && (
            <>
              <small>
                {r.kind === "quiz" ? "Question" : r.kind === "football" ? "Penalty" : "Ball"}{" "}
                {r.round + 1} / {r.total}
              </small>
              {r.eliminated ? (
                <p>Eliminated · Watching the remaining players.</p>
              ) : r.challenge || r.variant === "typing" ? (
                <div className="v3-race">
                  <h2>{r.challenge?.name ?? "Copy the prompt"}</h2>
                  <p>{r.challenge?.prompt ?? r.card?.prompt}</p>
                  {r.challenge && <p>Input is an integer array. Return one integer.</p>}
                  <textarea
                    aria-label="Race submission"
                    autoCapitalize="off" autoCorrect="off"
                    spellCheck={false}
                    onPaste={(e) => {
                      if (!r.challenge) e.preventDefault();
                    }}
                    maxLength={16000}
                    value={text}
                    placeholder={r.challenge?.starter ?? "Type here"}
                    onChange={(e) => write(e.target.value)}
                  />
                  {r.challenge && (
                    <button onClick={() => write(r.challenge!.starter)}>Load starter</button>
                  )}
                  <button
                    className="sz-primary"
                    disabled={busy || !text.trim()}
                    onClick={() => act("answer")}
                  >
                    Check finish
                  </button>
                  <p role="status">{feedback}</p>
                </div>
              ) : r.locked ? (
                <p role="status">
                  <Check size={18} /> Locked in. Waiting for{" "}
                  {r.board
                    .filter((p) => !p.left && !p.out && !p.ready)
                    .map((p) => p.name)
                    .join(", ")}
                  .
                </p>
              ) : r.card ? (
                <>
                  <h2>{r.card.prompt}</h2>
                  <div className="sz-grid answers">
                    {r.card.choices.map((c, i) => (
                      <button
                        key={r.round + ":" + i}
                        disabled={busy}
                        onClick={() => act("answer", i)}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <SportsPlay
                  key={r.round}
                  kind={r.kind}
                  busy={busy}
                  attacking={r.seat === r.attacker}
                  play={(pick) => act("answer", pick)}
                />
              )}
            </>
          )}
          <button disabled={busy} onClick={leave}>
            {r.state === "finished" ? "New match" : "Leave room"}
          </button>
        </>
      )}
      {(error || lost) && <p role="alert">{error || lost}</p>}
    </section>
  );
}
