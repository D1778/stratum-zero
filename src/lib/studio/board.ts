export const startBoard = "rnbqkbnrpppppppp" + ".".repeat(32) + "PPPPPPPPRNBQKBNR";
export type Chess = { board: string; turn: number; rights: string; ep: number; half: number };
export const initial: Chess = { board: startBoard, turn: 0, rights: "KQkq", ep: -1, half: 0 };
export const side = (p: string) => (p === "." ? -1 : p === p.toUpperCase() ? 0 : 1);
function reaches(b: string, i: number, j: number) {
  const p = b[i].toLowerCase(),
    x = (j % 8) - (i % 8),
    y = (j >> 3) - (i >> 3),
    dx = Math.abs(x),
    dy = Math.abs(y);
  if (i === j) return false;
  if (p === "p") return dx === 1 && y === (side(b[i]) ? 1 : -1);
  if (p === "k") return Math.max(dx, dy) === 1;
  if (p === "n") return dx * dy === 2;
  if (!((dx === dy && "bq".includes(p)) || ((!dx || !dy) && "rq".includes(p)))) return false;
  const step = Math.sign(x) + 8 * Math.sign(y);
  for (let k = i + step; k !== j; k += step) if (b[k] !== ".") return false;
  return true;
}
export function checked(b: string, t: number) {
  const k = b.indexOf(t ? "k" : "K");
  return [...b].some((p, i) => side(p) === 1 - t && reaches(b, i, k));
}
export function move(s: Chess, i: number, j: number, promote = "Q"): Chess | null {
  const { board: b, turn: t } = s;
  if (
    !Number.isInteger(i) ||
    !Number.isInteger(j) ||
    !b[i] ||
    !b[j] ||
    side(b[i]) !== t ||
    side(b[j]) === t ||
    b[j].toLowerCase() === "k"
  )
    return null;
  const p = b[i].toLowerCase(),
    d = t ? 8 : -8,
    a = [...b];
  let ep = -1;
  if (p === "p") {
    if (j === i + 2 * d && i >> 3 === (t ? 1 : 6) && b[i + d] === "." && b[j] === ".")
      ep = i + d;
    else if (reaches(b, i, j)) {
      if (j === s.ep) a[j - d] = ".";
      else if (b[j] === ".") return null;
    } else if (j !== i + d || b[j] !== ".") return null;
    if (j < 8 || j >= 56) {
      if (!/^[QRBN]$/.test(promote)) return null;
      a[i] = t ? promote.toLowerCase() : promote;
    }
  } else if (p === "k" && Math.abs(i - j) === 2) {
    const dir = Math.sign(j - i),
      right = dir === 1 ? "K" : "Q",
      rook = i + (dir === 1 ? 3 : -4);
    if (
      i !== (t ? 4 : 60) ||
      !s.rights.includes(t ? right.toLowerCase() : right) ||
      checked(b, t) ||
      a[i + dir] !== "." ||
      a[j] !== "." ||
      (dir < 0 && a[i - 3] !== ".") ||
      a[rook] !== (t ? "r" : "R")
    )
      return null;
    const mid = [...a];
    mid[i] = ".";
    mid[i + dir] = b[i];
    if (checked(mid.join(""), t)) return null;
    a[i + dir] = a[rook];
    a[rook] = ".";
  } else if (!reaches(b, i, j)) return null;
  a[j] = a[i];
  a[i] = ".";
  const board = a.join("");
  if (checked(board, t)) return null;
  let rights = s.rights;
  if (p === "k") rights = rights.replace(t ? /[kq]/g : /[KQ]/g, "");
  [0, 7, 56, 63].forEach((n, k) => {
    if (n === i || n === j) rights = rights.replace("qkQK"[k], "");
  });
  return { board, turn: 1 - t, ep, rights, half: p === "p" || b[j] !== "." ? 0 : s.half + 1 };
}
export function status(s: Chess) {
  const check = checked(s.board, s.turn);
  const pieces = s.board.replace(/[.kK]/g, "");
  if (s.half >= 100 || /^[bnBN]?$/.test(pieces)) return "Draw";
  for (let i = 0; i < 64; i++)
    if (side(s.board[i]) === s.turn)
      for (let j = 0; j < 64; j++) if (move(s, i, j)) return check ? "Check" : "Playing";
  return check ? "Checkmate" : "Stalemate";
}
export type Disc = { x: number; y: number; vx: number; vy: number; id: number };
export const rack = (): Disc[] =>
  Array.from({ length: 9 }, (_, id) => ({
    id,
    x: 50 + ((id % 3) - 1) * 6,
    y: 50 + (Math.floor(id / 3) - 1) * 6,
    vx: 0,
    vy: 0,
  }));
export function strike(coins: Disc[], turn: number, x: number, angle: number, power: number) {
  const a = (angle * Math.PI) / 180;
  const balls = [
    ...coins.map((c) => ({ ...c })),
    {
      id: 9,
      x,
      y: turn ? 15 : 85,
      vx: (Math.sin(a) * power) / 60,
      vy: ((turn ? 1 : -1) * Math.cos(a) * power) / 60,
    },
  ];
  const frames: Disc[][] = [];
  for (let n = 0; n < 480; n++) {
    for (const b of balls) {
      b.x += b.vx;
      b.y += b.vy;
      b.vx *= 0.986;
      b.vy *= 0.986;
      if (b.x < 3 || b.x > 97) {
        b.x = Math.max(3, Math.min(97, b.x));
        b.vx *= -0.9;
      }
      if (b.y < 3 || b.y > 97) {
        b.y = Math.max(3, Math.min(97, b.y));
        b.vy *= -0.9;
      }
    }
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      if (Math.hypot(Math.min(b.x, 100 - b.x), Math.min(b.y, 100 - b.y)) < 8)
        balls.splice(i, 1);
    }
    for (let i = 0; i < balls.length; i++)
      for (let j = 0; j < i; j++) {
        const b = balls[i],
          c = balls[j],
          dx = b.x - c.x,
          dy = b.y - c.y,
          d = Math.hypot(dx, dy);
        if (d >= 6 || !d) continue;
        const u = dx / d,
          v = dy / d,
          f = Math.max(0, (c.vx - b.vx) * u + (c.vy - b.vy) * v),
          gap = (6 - d) / 2;
        b.x += gap * u;
        b.y += gap * v;
        c.x -= gap * u;
        c.y -= gap * v;
        b.vx += u * f;
        b.vy += v * f;
        c.vx -= u * f;
        c.vy -= v * f;
      }
    if (n % 3 === 0) frames.push(balls.map((b) => ({ ...b })));
    if (balls.every((b) => Math.hypot(b.vx, b.vy) < 0.006)) break;
  }
  const rest = balls.filter((b) => b.id !== 9).map((b) => ({ ...b, vx: 0, vy: 0 }));
  return {
    frames,
    rest,
    points: coins.length - rest.length - (balls.some((b) => b.id === 9) ? 0 : 1),
  };
}
