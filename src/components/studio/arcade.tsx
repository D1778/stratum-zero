"use client";
import { useState, useEffect } from "react";
import { registry } from "../minigames/registry";
import { RunKey } from "../minigames/shared";
import type { MiniGameDifficulty, GameResult, GameKey } from "@/lib/game/minigame-rules";
type Round = { prompt: string; tiles: string[]; solution: string[]; hide?: boolean };
function shuffle<T>(items: T[]) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const names = [
  ["Bracket Drop", "Close the nested delimiters from the inside out."],
  ["Stack Memory", "Memorise the stack, then pop the values in reverse order."],
  ["Packet Runner", "Deliver the packets in the order they arrived."],
  ["Hex Relay", "Convert a decimal value into hexadecimal digits."],
  ["Sort Rush", "Select each reading from lowest to highest."],
  ["Bit Flip", "Enter the binary complement. Flip every 0 and 1."],
  ["Parity Gate", "Select only even signals in ascending order."],
  ["Recursive Return", "Follow the call stack as the recursion unwinds."],
  ["Logic Circuit", "Compute the bitwise result from left to right."],
  ["Code Repair", "Assemble a valid program from shuffled lines."],
  ["Priority Dispatch", "Serve the highest priority first. Larger numbers win."],
  ["Grid Trace", "Calculate a route across the grid."],
];
const scripts = [
  [
    "def total(values):",
    "    result = 0",
    "    for x in values:",
    "        result += x",
    "    return result",
  ],
  [
    "function first(a) {",
    "  if (!a.length) return null;",
    "  const value = a[0];",
    "  return value;",
    "}",
  ],
  ["SELECT team, COUNT(*)", "FROM pilots", "WHERE xp > 0", "GROUP BY team", "ORDER BY team"],
  [
    "def names(rows):",
    "    found = []",
    "    for row in rows:",
    "        found.append(row.name)",
    "    return found",
  ],
  ["function double(x) {", "  const n = x * 2;", "  if (n < 0) return 0;", "  return n;", "}"],
];
function make(game: number, level: number, round: number): Round {
  const n = 4 + level;
  const rand = (k: number) => Math.floor(Math.random() * k);
  const digits = Array.from({ length: 10 }, (_, i) => String(i)),
    bits = ["0", "1"];
  const values = shuffle(digits).slice(0, n),
    sorted = values.slice().sort();
  const binary = () => Array.from({ length: n }, () => bits[rand(2)]);
  const a = binary(),
    b = binary();
  switch (game) {
    case 0: {
      const open = "([{<",
        tiles = [...")]}>"];
      const order = values.map((v) => +v % 4);
      return {
        prompt: order.map((i) => open[i]).join(" "),
        tiles,
        solution: order.reverse().map((i) => tiles[i]),
      };
    }
    case 1:
    case 2:
      return {
        prompt: values.join(" → "),
        tiles: digits,
        solution: game === 1 ? values.reverse() : values,
        hide: true,
      };
    case 3: {
      const x = rand(16 ** (level + 2) - 16) + 16;
      return {
        prompt: x + " in base 16",
        tiles: [...digits, ..."ABCDEF"],
        solution: [...x.toString(16).toUpperCase()],
      };
    }
    case 4:
    case 10:
      return {
        prompt: game === 4 ? "Ascending" : "Highest first",
        tiles: values,
        solution: game === 4 ? sorted : sorted.reverse(),
      };
    case 5:
      return {
        prompt: a.join(""),
        tiles: bits,
        solution: a.map((x) => (x === "0" ? "1" : "0")),
      };
    case 6: {
      const tiles = shuffle(["2", ...values.filter((v) => v !== "2")]);
      return {
        prompt: "Even numbers only",
        tiles,
        solution: tiles.filter((v) => +v % 2 === 0).sort(),
      };
    }
    case 7: {
      const x = n + rand(3);
      return {
        prompt: `f(${x}) · if n > 0, call f(n−1) then print n`,
        tiles: shuffle(digits),
        solution: digits.slice(1, x + 1),
      };
    }
    case 8: {
      const op = round % 3;
      return {
        prompt: [a.join(""), ["AND", "OR", "XOR"][op], b.join("")].join(" "),
        tiles: bits,
        solution: a.map((x, i) =>
          String(op === 0 ? +x & +b[i] : op === 1 ? +x | +b[i] : +x ^ +b[i]),
        ),
      };
    }
    case 9:
      return {
        prompt: "Put the lines in order",
        tiles: shuffle(scripts[round]),
        solution: scripts[round],
      };
    default: {
      const x = rand(n) + 1,
        y = rand(n) + 1;
      return {
        prompt: `Move from (0,0) to (${x},${y}). Finish X before Y.`,
        tiles: ["↑", "→", "↓", "←"],
        solution: [...Array<string>(x).fill("→"), ...Array<string>(y).fill("↑")],
      };
    }
  }
}
function Puzzle({
  id,
  level,
  end,
}: {
  id: number;
  level: number;
  end: (result: GameResult) => void;
}) {
  const [round, set] = useState(0),
    [step, advance] = useState(0),
    [lives, lose] = useState(3),
    [task, load] = useState(() => make(id, level, 0)),
    [visible, show] = useState(true),
    [start] = useState(() => Date.now()),
    [message, tell] = useState("");
  const duration = 75 - 15 * level,
    [seconds, tick] = useState(duration);
  useEffect(() => {
    const t = setInterval(() => {
      const left = duration - Math.floor((Date.now() - start) / 1000);
      if (left <= 0) {
        clearInterval(t);
        end({ won: false, score: 20 * round, durationMs: duration * 1000 });
      } else tick(left);
    }, 300);
    return () => clearInterval(t);
  }, [start, duration, round, end]);
  useEffect(() => {
    if (!task.hide) return;
    const t = setTimeout(() => show(false), 2600);
    return () => clearTimeout(t);
  }, [task]);
  function hit(v: string) {
    if (v !== task.solution[step]) {
      if (lives === 1) {
        end({ won: false, score: 20 * round, durationMs: (duration - seconds) * 1000 });
        return;
      }
      lose(lives - 1);
      tell("Miss · try that step again");
      return;
    }
    tell("");
    if (step + 1 < task.solution.length) {
      advance(step + 1);
      return;
    }
    if (round === 4) {
      end({ won: true, score: 100, durationMs: (duration - seconds) * 1000 });
      return;
    }
    set(round + 1);
    advance(0);
    show(true);
    load(make(id, level, round + 1));
  }
  return (
    <>
      <small>
        Round {round + 1}/5 · {seconds}s · {lives} lives
      </small>
      <h2>{task.hide && !visible ? "Recall the sequence" : task.prompt}</h2>
      <pre>
        {task.solution.slice(0, step).join(id === 9 ? "\n" : " ") || "…"} · {step}/
        {task.solution.length}
      </pre>
      <div className="sz-row">
        {task.tiles.map((v) => (
          <button disabled={!!task.hide && visible} key={v} onClick={() => hit(v)}>
            {v}
          </button>
        ))}
      </div>
      <p role="status">{message}</p>
    </>
  );
}
export default function Arcade() {
  const games = [...Object.values(registry).map((g) => [g.name, g.rules]), ...names];
  const [game, pick] = useState(-1),
    [difficulty, level] = useState<MiniGameDifficulty>("easy"),
    [seed, reset] = useState(0),
    [result, end] = useState<GameResult>();
  function start(i: number) {
    pick(i);
    reset((crypto.getRandomValues(new Uint32Array(1))[0] % 2147483646) + 1);
    end(undefined);
  }
  const Game = registry[Object.keys(registry)[game] as GameKey]?.component;
  if (game >= 0)
    return (
      <section className="sz-box">
        <button onClick={() => pick(-1)}>← All games</button>
        <h2>{games[game][0]}</h2>
        <p>{games[game][1]}</p>
        {result ? (
          <>
            <h3>
              {result.won ? "Cleared" : "Run ended"} · {result.score}/100
            </h3>
            <button className="sz-primary" onClick={() => start(game)}>
              Replay
            </button>
          </>
        ) : Game ? (
          <RunKey.Provider value={"practice:" + seed}>
            <Game difficulty={difficulty} seed={seed} onFinish={end} />
          </RunKey.Provider>
        ) : (
          <Puzzle
            id={game - 3}
            level={["easy", "medium", "hard"].indexOf(difficulty)}
            end={end}
          />
        )}
      </section>
    );
  return (
    <>
      <div className="sz-row">
        {(["easy", "medium", "hard"] as const).map((v) => (
          <button key={v} aria-pressed={difficulty === v} onClick={() => level(v)}>
            {v}
          </button>
        ))}
        <p>Free practice · No ranked points or lives at stake.</p>
      </div>
      <div className="sz-grid">
        {games.map(([title, description], i) => (
          <section className="sz-box" key={title}>
            <small>Game {String(i + 1).padStart(2, "0")}</small>
            <h2>{title}</h2>
            <p>{description}</p>
            <button onClick={() => start(i)}>Play {title}</button>
          </section>
        ))}
      </div>
    </>
  );
}
