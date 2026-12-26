import { useState } from "react";
import type { Battle, Format } from "@/lib/studio/match";

function Pitch({
  kind,
  shot,
  guard,
  replay = false,
}: {
  kind: Format;
  shot?: number;
  guard?: number;
  replay?: boolean;
}) {
  const football = kind === "football",
    x = 60 + 100 * (shot ?? 1),
    gx = 60 + 100 * (guard ?? 1);
  return (
    <svg className="match-field" viewBox="0 0 320 120" aria-hidden="true">
      <rect width="320" height="120" fill="#063b36" />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={40 * i} width="20" height="120" fill="#16bc87" opacity=".1" />
      ))}
      {football ? (
        <g stroke="white" fill="none">
          <path d="M0 65H320 M10 65V9H310V65" strokeWidth="3" />
          {Array.from({ length: 29 }, (_, i) => (
            <path key={i} d={"M" + (20 + i * 10) + " 10v55"} opacity=".19" />
          ))}
          {Array.from({ length: 5 }, (_, i) => (
            <path key={i} d={"M10 " + (19 + i * 10) + "h300"} opacity=".19" />
          ))}
          <path d="M42 65L23 88H297L278 65" />
          <g
            transform={"translate(" + gx + " 40)"}
            stroke="#f9ca52"
            strokeLinecap="round"
            strokeWidth="6"
          >
            <circle cy="-13" r="4" />
            <path d="M-16 -11L0 -2L16 -11M0 -2V9L-9 20M0 9L9 20" />
          </g>
        </g>
      ) : (
        <>
          <path fill="#c9a06b" d="M130 5H190L220 120H100Z" />
          <path stroke="white" d="M120 23H200M90 99H230" />
          {[154, 160, 166].map((n) => (
            <path key={n} stroke="#fff" strokeWidth="3" d={"M" + n + " 6v13m0 62v14"} />
          ))}
          <path
            d={"M160 105L" + gx + " 48"}
            stroke="#ff9864"
            strokeDasharray="4 3"
            strokeWidth="3"
          />
          <path d="M176 105l13 -27" stroke="#ffe5aa" strokeWidth="9" />
        </>
      )}
      {[60, 160, 260].map((n) => (
        <circle
          key={n}
          cx={n}
          cy="35"
          r="16"
          stroke="#8effed"
          fill={shot !== undefined && x === n ? "#58ffe373" : "transparent"}
        />
      ))}
      <g transform={"translate(" + x + " 35)"}>
        <circle
          r="7"
          fill={football ? "white" : "#ef415e"}
          stroke="#132031"
          className={replay && shot !== undefined ? "match-flight" : ""}
          style={
            {
              transform:
                replay && shot !== undefined ? "none" : "translate(" + (160 - x) + "px,70px)",
              "--dx": 160 - x + "px",
            } as React.CSSProperties
          }
        />
      </g>
    </svg>
  );
}

export function SportsPlay({
  kind,
  busy,
  attacking,
  play,
}: {
  kind: Format;
  busy: boolean;
  attacking: boolean;
  play: (pick: number) => void;
}) {
  const [zone, setZone] = useState<number>();
  const football = kind === "football";
  const [pace, selectPace] = useState(0);
  const move = football ? (attacking ? "Shoot" : "Dive") : attacking ? "Bat" : "Bowl";
  return (
    <div className="match-play">
      <h2>
        {football
          ? attacking
            ? "Your penalty"
            : "You’re in goal"
          : attacking
            ? "You’re batting"
            : "You’re bowling"}
      </h2>
      <Pitch
        kind={kind}
        shot={attacking ? zone : undefined}
        guard={attacking ? undefined : zone}
      />
      <div>
        <b>{move}</b>
        {(football ? ["Left", "Centre", "Right"] : ["Leg", "Straight", "Off"]).map(
          (label, i) => (
            <button
              key={label}
              disabled={busy}
              aria-label={move + " " + label}
              aria-pressed={zone === i}
              onClick={() => setZone(i)}
            >
              {label}
            </button>
          ),
        )}
      </div>
      {!football && (
        <div>
          <b>{attacking ? "Time" : "Pace"}</b>
          {(attacking ? ["Late", "On time", "Early"] : ["Slow", "Stock", "Fast"]).map(
            (t, i) => (
              <button
                key={t}
                aria-pressed={pace === i}
                disabled={busy}
                onClick={() => selectPace(i)}
              >
                {t}
              </button>
            ),
          )}
        </div>
      )}
      <button
        className="sz-primary"
        disabled={busy || zone === undefined}
        onClick={() => zone !== undefined && play(zone + (football ? 0 : pace * 3))}
      >
        Lock in {move.toLowerCase()}
      </button>
    </div>
  );
}
export function Replay({ room: r }: { room: Battle }) {
  const last = r.last!;
  const seat = last.attacker ?? 0;
  const p = last.plays[seat];
  const football = r.kind === "football";
  const zones = football ? ["Left", "Centre", "Right"] : ["Leg", "Straight", "Off"];
  return (
    <div role="status" className="match-replay">
      <Pitch kind={r.kind} shot={p.shot} guard={p.guard} replay />
      <div>
        <small>
          {football ? "Penalty" : "Ball"} {last.round + 1}
        </small>
        <br />
        {seat === r.seat ? "You" : r.board.find((b) => b.seat === seat)?.name} &middot;{" "}
        {p.shot === undefined
          ? "Timed out"
          : football
            ? p.points
              ? "Goal"
              : "Saved"
            : p.points + " runs"}
        <br />
        <small>
          {p.shot === undefined ? "No shot" : zones[p.shot]} vs{" "}
          {p.guard === undefined ? "No response" : zones[p.guard]}
        </small>
      </div>
    </div>
  );
}
