"use client";
import { useState, useEffect, useRef } from "react";
import { Timer, TriangleAlert, Lightbulb, ScanLine } from "lucide-react";
import { type Move, type RoomView, duration } from "@/lib/game/trap";
import { playTrap } from "./actions";
import { Vault } from "./vault";
function clock(ms: number) {
  const s = Math.ceil(ms / 1000);
  return [Math.floor(s / 60), s % 60].map((v) => String(v).padStart(2, "0")).join(":");
}
const titles = ["Restore power", "Bridge the relays", "Release the lock", "Choose your exit"];
export default function Room({ initial }: { initial: RoomView | null }) {
  const [room, set] = useState(initial),
    [left, time] = useState(initial?.remaining ?? duration),
    [busy, wait] = useState(false),
    [error, report] = useState(""),
    [note, inspect] = useState(false);
  const [digits, enter] = useState(""),
    [bits, flip] = useState("0000");
  const lock = useRef(false);
  const step = room?.step ?? 0;
  const ended = room?.won || left <= 0;
  const playing = room && !ended;
  useEffect(() => {
    if (!room || room.won || !room.remaining) return;
    const end = performance.now() + room.remaining;
    const tick = () => time(Math.max(0, end - performance.now()));
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [room]);
  async function act(kind: Move["kind"], value = "") {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    report("");
    try {
      const result = await playTrap({
        id: room?.id ?? null,
        revision: room?.revision ?? 0,
        kind,
        value,
      });
      set(result);
      time(result?.remaining ?? duration);
      if (result?.step !== step || kind === "start") {
        enter("");
        flip("0000");
        inspect(false);
      }
    } catch {
      report("Connection lost. Sync to check your last move.");
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  const alarm =
    !!room &&
    !room.won &&
    (left <= 60000 || room.message.includes("−30") || room.message.includes("−60"));
  return (
    <section className="trap" data-alarm={alarm}>
      <div className="trap-head">
        <b>SECTOR 07 / CONTAINMENT</b>
        <strong role="timer">
          <Timer size={19} />
          {clock(left)}
        </strong>
      </div>
      <div className="trap-body">
        <div className="trap-scene">
          <Vault step={step} alarm={alarm} />
          <div className="trap-stages">
            {["Console", "Relays", "Lock", "Exit"].map((t, i) => (
              <span key={t} aria-current={i === step ? "step" : undefined}>
                {step > i ? "✓" : "0" + (i + 1)} {t}
              </span>
            ))}
          </div>
          {playing && (
            <>
              <button className="trap-scan" aria-expanded={note} onClick={() => inspect(!note)}>
                <ScanLine size={17} /> Inspect yellow markings
              </button>
              {note && (
                <p className="trap-note">
                  Scratched into the steel — “They painted EXIT on a loop. Follow the air.”
                </p>
              )}
              <div className="trap-log">
                Field notes ·{" "}
                {room.key === null ? "No codes recovered" : <b>Power key {room.key}</b>}
                {room.cells && <b>Active relays {room.cells.join(" + ")}</b>}
              </div>
            </>
          )}
        </div>
        <div className="trap-panel">
          {!room ? (
            <>
              <small>ESCAPE ROOM / 01</small>
              <h2>The Trap</h2>
              <p>
                You wake up in a sealed maintenance bay. Crack three linked locks, then find the
                way out. Someone has rigged one of the exits.
              </p>
              <ul>
                <li>8 minutes. The clock runs even if you leave.</li>
                <li>Wrong code −30s · Hint −15s · False exit −60s</li>
                <li>Progress saves after each move. No ranked points at risk.</li>
              </ul>
              <button className="trap-go" disabled={busy} onClick={() => act("start")}>
                Enter the trap →
              </button>
            </>
          ) : ended ? (
            <>
              <small>SECTOR 07 / {room.won ? "CLEAR" : "LOCKDOWN"}</small>
              <h2>{room.won ? "You escaped" : "Time ran out"}</h2>
              <p>
                {room.won
                  ? "Cold air hits your face. The hatch seals behind you."
                  : "The shutters dropped. Try again with a new circuit."}
              </p>
              <p>
                {Math.min(3, step)} / 3 locks · {room.mistakes} mistakes · {room.hintCount}{" "}
                hints
              </p>
              <button className="trap-go" disabled={busy} onClick={() => act("start")}>
                Play again
              </button>
            </>
          ) : (
            <>
              <small>{step === 3 ? "FINAL DECISION" : "LOCK 0" + (step + 1) + " / 03"}</small>
              <h2>{titles[step]}</h2>
              <p role="status" className="trap-status">
                {room.message}
              </p>
              <fieldset disabled={busy}>
                {step === 0 && (
                  <>
                    <p>Trace the console program. Enter the final value of power.</p>
                    <pre>{`cells = [${room.digits.join(", ")}]\npower = 0\nfor i in range(3):\n  power += cells[i] * (i + 2)`}</pre>
                  </>
                )}
                {step === 1 && (
                  <>
                    <p>Switch on exactly two relays. All three rules must hold.</p>
                    <ol>
                      <li>A and B have opposite states.</li>
                      <li>C matches A.</li>
                      <li>D is on if and only if the power key is odd.</li>
                    </ol>
                    <div className="trap-switch">
                      {Array.from("ABCD", (letter, i) => (
                        <button
                          key={letter}
                          aria-pressed={bits[i] === "1"}
                          onClick={() =>
                            flip(
                              bits.slice(0, i) +
                                (bits[i] === "1" ? "0" : "1") +
                                bits.slice(i + 1),
                            )
                          }
                        >
                          {letter} · {i + 1}
                          <br />
                          {bits[i] === "1" ? "ON" : "OFF"}
                        </button>
                      ))}
                    </div>
                    <button className="trap-go" onClick={() => act("answer", bits)}>
                      Test circuit
                    </button>
                  </>
                )}
                {step === 2 && (
                  <>
                    <p>
                      Split the power key into tens and ones. Low and high are the active relay
                      numbers, smallest first. What four digits print?
                    </p>
                    <pre>{`stack = [tens, low, ones, high]\nwhile stack:\n  print(stack.pop(), end="")`}</pre>
                  </>
                )}
                {(step === 0 || step === 2) && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (digits.length === (step === 0 ? 2 : 4)) void act("answer", digits);
                    }}
                  >
                    <label>
                      {step === 0 ? "Two-digit power key" : "Four-digit lock code"}
                      <input
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={step === 0 ? 2 : 4}
                        value={digits}
                        onChange={(e) => enter(e.target.value.replace(/\D/g, ""))}
                      />
                    </label>
                    <button
                      className="trap-go"
                      disabled={digits.length !== (step === 0 ? 2 : 4)}
                    >
                      Submit code
                    </button>
                  </form>
                )}
                {step === 3 && (
                  <>
                    <p>
                      <TriangleAlert size={16} /> One route sends you back and costs a minute.
                      Inspect the room before choosing.
                    </p>
                    <button className="trap-go" onClick={() => act("answer", "door")}>
                      Open the EXIT door
                    </button>
                    <button onClick={() => act("answer", "vent")}>
                      Crawl through AIR / 07
                    </button>
                  </>
                )}
                {room.hint ? (
                  <p className="trap-note">{room.hint}</p>
                ) : (
                  <button onClick={() => act("hint")}>
                    <Lightbulb size={16} /> Reveal hint · −15s
                  </button>
                )}
              </fieldset>
            </>
          )}
          {error && (
            <div role="alert">
              {error}
              <button onClick={() => act("sync")}>Sync</button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
