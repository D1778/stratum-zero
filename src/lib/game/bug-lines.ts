import { sequence } from "./minigame-rules";

// Each row pairs a valid line with a broken version in the same language.
export const pairs = {
  JavaScript: [
    ["let x = 7;", "let = x 7;"],
    ["const id = 42;", "const id 42;"],
    ["return a + b;", "return a + ;"],
    ["if (ok) go();", "if ok go();"],
    ["let n = arr[0];", "let n = arr[0);"],
    ["const a = [1, 2];", "const a = [1 2];"],
    ["let a = 'hi';", "let a = 'hi;"],
    ["alert('ok');", "alert('ok';"],
    ["const f = x => x;", "const f = x -> x;"],
    ["let x = 2 ** 3;", "let x = 2 *** 3;"],
    ["let y = !done;", "let y = not done;"],
    ["if (a && b) go();", "if (a and b) go();"],
    ["user.id = 1;", "user..id = 1;"],
    ["const z = {x: 1};", "const z = {x 1};"],
    ["let s = a ?? b;", "let s = a ?? ;"],
    ["let n = i++;", "let n = ++;"],
    ["let x = a === b;", "let x = a ==== b;"],
    ["fn(a, b);", "fn(a b);"],
    ["let x = a ? b : c;", "let x = a ? b c;"],
    ["let x = foo?.id;", "let x = foo?.;"],
    ["const a = [...b];", "const a = [..b];"],
    ["var sum = 1 + 2;", "var sum = 1 + * 2;"],
    ["let x = 0xff;", "let x = 0xzz;"],
    ["while (n) n--;", "while n n--;"],
    ["let x = (a + b);", "let x = (a + b];"],
    ["const n = 'a' + b;", "const n = 'a' b;"],
    ["let x = Math.PI;", "let x = Math:PI;"],
    ["let {id} = user;", "let {id = user;"],
    ["let row = a[i];", "let row = a[];"],
    ["const x = 1_000;", "const x = 1__000;"],
  ],
  Python: [
    ["print('hi')", "print('hi'"],
    ["for i in items:", "for i of items:"],
    ["if n == 0:", "if n = 0:"],
    ["def add(x, y):", "def add(x y):"],
    ["x = [1, 2]", "x = [1 2]"],
    ["n = len(data)", "n = len(data]"],
    ["if not done:", "if !done:"],
    ["if a and b:", "if a && b:"],
    ["items.append(3)", "items..append(3)"],
    ["x = a ** 2", "x = a *** 2"],
    ["name = 'Ana'", "name = 'Ana"],
    ["total += price", "total + = price"],
    ["while active:", "while active"],
    ["x = a[1:3]", "x = a[1;3]"],
    ["class Node:", "class Node()"],
    ["x = lambda a: a", "x = lambda a => a"],
    ["from math import pi", "from math get pi"],
    ["data = {'x': 4}", "data = {'x' 4}"],
    ["a, b = b, a", "a, b = b a"],
    ["x = 1 if ok else 0", "x = ok ? 1 : 0"],
    ["for i in range(3):", "for i range(3):"],
    ["s = f'{name}'", "s = f'{name'"],
    ["x = 0b101", "x = 0b102"],
    ["print(x, y)", "print(x,,y)"],
    ["if x is None:", "if x === None:"],
    ["x = [n for n in a]", "x = [n for in a]"],
    ["a = (1, 2)", "a = (1, 2]"],
    ["with lock:", "with lock {"],
    ["x = a // 2", "x = a //"],
    ["n = 4", "4 = n"],
  ],
} as const;

export function bugStream(seed: number) {
  const rng = sequence(seed);
  const rows = Object.entries(pairs).flatMap(([lang, items]) =>
    items.map((pair) => ({ lang, pair })),
  );
  for (let i = rows.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [rows[i], rows[j]] = [rows[j], rows[i]];
  }
  // Two bugs in each quartet. Every board contains enough opportunities to win.
  const flags: boolean[] = [];
  for (let i = 0; i < rows.length; i += 4) {
    const slots = [0, 1, 2, 3];
    slots.splice(Math.floor(rng() * 4), 1);
    slots.splice(Math.floor(rng() * 3), 1);
    for (let j = 0; j < 4; j++) flags.push(slots.includes(j));
  }
  // Leave time to read the first bug before its row scrolls away.
  flags.splice(0, 4, false, false, true, true);
  return rows.map(({ lang, pair }, i) => ({
    lang: lang === "Python" ? "PY" : "JS",
    bug: flags[i],
    text: pair[Number(flags[i])],
  }));
}
