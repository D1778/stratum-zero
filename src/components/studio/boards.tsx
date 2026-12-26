"use client";
import { useState, useEffect, useRef } from "react";
import { initial, move, status, side, rack, strike, type Disc } from "@/lib/studio/board";
export type Cable = {
  seat: number;
  send: (v: number[]) => void;
  receive: ((v: number[]) => void) | null;
};
const icons = "KQRBNPkqrbnp",
  glyphs = "♔♕♖♗♘♙♚♛♜♝♞♟";
export function ChessBoard({ wire }: { wire?: Cable }) {
  const [s, set] = useState(initial),
    [from, pick] = useState(-1),
    [promo, choose] = useState(0),
    [ply, count] = useState(0);
  const result = status(s),
    done = !["Check", "Playing"].includes(result);
  const own = !wire || wire.seat === s.turn;
  function play(i: number, j: number, k: number) {
    if (done || !Number.isInteger(k) || k < 0 || k > 3) return;
    const next = move(s, i, j, "QRBN"[k]);
    if (!next) return;
    if (own) wire?.send([ply, i, j, k]);
    set(next);
    pick(-1);
    count(ply + 1);
  }
  useEffect(() => {
    if (wire)
      wire.receive = ([n, i, j, k]) => {
        if (!own && n === ply) play(i, j, k);
      };
    return () => {
      if (wire) wire.receive = null;
    };
  });
  const name = s.turn ? "Black" : "White";
  return (
    <>
      <div className="v3-line">
        <b>
          {result === "Checkmate"
            ? (s.turn ? "White" : "Black") + " wins"
            : done
              ? result
              : name + " to move · " + result}
        </b>
        <small>
          {wire ? (wire.seat ? "You play black" : "You play white") : "Pass and play"} · Move{" "}
          {Math.floor(ply / 2) + 1}
        </small>
      </div>
      <div className="v3-board">
        {Array.from({ length: 64 }, (_, n) => {
          const i = wire?.seat ? 63 - n : n,
            p = s.board[i],
            valid = from >= 0 && !!move(s, from, i);
          return (
            <button
              key={i}
              data-dark={!!(((i % 8) + (i >> 3)) % 2)}
              data-white={side(p) === 0}
              aria-label={"abcdefgh"[i % 8] + (8 - (i >> 3)) + " " + p}
              data-target={valid}
              data-picked={i === from}
              onClick={() => {
                if (!own || done) return;
                if (valid) play(from, i, promo);
                else pick(side(p) === s.turn && i !== from ? i : -1);
              }}
            >
              {glyphs[icons.indexOf(p)]}
            </button>
          );
        })}
      </div>
      <label>
        Promote to{" "}
        <select value={promo} onChange={(e) => choose(Number(e.target.value))}>
          {["Queen", "Rook", "Bishop", "Knight"].map((p, i) => (
            <option key={p} value={i}>
              {p}
            </option>
          ))}
        </select>
      </label>
      <p>
        Choose a piece, then a highlighted square. Casual chess with castling, en passant and
        promotion.
      </p>
    </>
  );
}
export function Carrom({ wire }: { wire?: Cable }) {
  const [coins, set] = useState(rack),
    [frame, paint] = useState<Disc[]>(),
    [points, score] = useState([0, 0]),
    [n, next] = useState(0);
  const [x, place] = useState(50),
    [angle, aim] = useState(0),
    [power, hit] = useState(83);
  const timer = useRef(0),
    turn = n % 2,
    own = !wire || wire.seat === turn,
    done = !coins.length || n >= 24;
  useEffect(() => () => clearInterval(timer.current), []);
  function play(xx: number, a: number, p: number) {
    if (
      frame ||
      done ||
      ![xx, a, p].every(Number.isFinite) ||
      xx < 20 ||
      xx > 80 ||
      Math.abs(a) > 75 ||
      p < 10 ||
      p > 100
    )
      return;
    if (own) wire?.send([n, xx, a, p]);
    const { frames, rest, points: gain } = strike(coins, turn, xx, a, p);
    let i = 0;
    paint(frames[0]);
    timer.current = window.setInterval(() => {
      if (++i < frames.length) paint(frames[i]);
      else {
        clearInterval(timer.current);
        paint(undefined);
        set(rest);
        score(points.map((v, j) => (j === turn ? Math.max(0, v + gain) : v)));
        next(n + 1);
      }
    }, 14);
  }
  useEffect(() => {
    if (wire)
      wire.receive = ([m, xx, a, p]) => {
        if (m === n && !own) play(xx, a, p);
      };
    return () => {
      if (wire) wire.receive = null;
    };
  });
  return (
    <>
      <div className="v3-line">
        <b>
          Mint {points[0]} · {points[1]} Violet
        </b>
        <small>
          {done
            ? points[0] === points[1]
              ? "Draw"
              : points[0] > points[1]
                ? "Mint wins"
                : "Violet wins"
            : (turn ? "Violet" : "Mint") + " strikes · " + (n + 1) + "/24"}
        </small>
      </div>
      <svg className="v3-carrom" viewBox="0 0 100 100">
        <rect width="100" height="100" rx="5" fill="#b97b49" />
        <rect x="3" y="3" width="94" height="94" rx="3" fill="#ffe0ab" />
        {[5, 95].flatMap((i) =>
          [5, 95].map((j) => <circle key={i * 100 + j} cx={i} cy={j} r="5" fill="#231632" />),
        )}
        <path d="M15 15H85 M15 85H85" stroke="#803930" />
        <circle cx="50" cy="50" r="14" fill="none" stroke="#81422d" />
        {!frame && (
          <line
            x1={x}
            y1={turn ? 15 : 85}
            x2={x + 25 * Math.sin((angle * Math.PI) / 180)}
            y2={(turn ? 15 : 85) + (turn ? 25 : -25) * Math.cos((angle * Math.PI) / 180)}
            stroke="#623121"
            strokeDasharray="2 1"
          />
        )}
        {(frame ?? [...coins, { x, y: turn ? 15 : 85, id: 9 }]).map((c) => (
          <circle
            key={c.id}
            cx={c.x}
            cy={c.y}
            r="2.9"
            stroke="#512119"
            strokeWidth=".35"
            fill={
              c.id === 9
                ? turn
                  ? "#c392ff"
                  : "#52ffcf"
                : c.id === 4
                  ? "#dc2244"
                  : c.id % 2
                    ? "white"
                    : "#1a182d"
            }
          />
        ))}
      </svg>
      <div className="sz-row">
        {[
          ["Position", x, place, 20, 80],
          ["Aim", angle, aim, -75, 75],
          ["Power", power, hit, 10, 100],
        ].map(([name, v, f, min, max]) => (
          <label key={String(name)}>
            {String(name)} {Number(v)}
            <input
              type="range"
              min={Number(min)}
              max={Number(max)}
              value={Number(v)}
              onChange={(e) => (f as (v: number) => void)(Number(e.target.value))}
            />
          </label>
        ))}
        <button
          className="sz-primary"
          disabled={!own || !!frame || done}
          onClick={() => play(x, angle, power)}
        >
          Strike
        </button>
      </div>
      <p>
        Pocket any coin for a point. Sinking your striker costs one. Alternate shots until the
        board clears or 24 shots are played.
      </p>
    </>
  );
}
