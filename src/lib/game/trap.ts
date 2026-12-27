import { z } from "zod";
export const duration = 480000;
export const trapState = z.object({
  id: z.uuid(),
  seed: z.number().int().min(0).max(999),
  step: z.number().int().min(0).max(4),
  until: z.number(),
  revision: z.number().int(),
  hints: z.array(z.number()),
  mistakes: z.number(),
  finished: z.number().nullable(),
  message: z.string(),
});
export type Trap = z.infer<typeof trapState>;
export const command = z.strictObject({
  id: z.uuid().nullable(),
  revision: z.number().int(),
  kind: z.enum(["start", "answer", "hint", "sync"]),
  value: z.string().max(12).default(""),
});
export type Move = z.infer<typeof command>;
export function createTrap(id: string, seed: number, now: number): Trap {
  return {
    id,
    seed,
    step: 0,
    until: now + duration,
    revision: 0,
    hints: [],
    mistakes: 0,
    finished: null,
    message: "The blast door just sealed. Restore the console.",
  };
}
export function clues(seed: number) {
  const digits = [
    (seed % 7) + 2,
    (Math.floor(seed / 7) % 7) + 2,
    (Math.floor(seed / 49) % 7) + 2,
  ];
  const key = digits[0] * 2 + digits[1] * 3 + digits[2] * 4;
  const switches = key % 2 ? "0101" : "1010";
  const cells = key % 2 ? [2, 4] : [1, 3];
  const pin = [cells[1], key % 10, cells[0], Math.floor(key / 10)].join("");
  return { digits, key, switches, cells, pin };
}
const hints = [
  "Multiply the three values by 2, 3 and 4 respectively, then add.",
  "Start with D. If D is on, only one other relay can be on. A and C must match.",
  "pop() takes the last item first. Write down each popped digit in order, including zero.",
  "The yellow paint near the door is a warning. Look for the air grille.",
];
export function advance(t: Trap, m: Move, now: number): Trap {
  if (
    t.id !== m.id ||
    t.revision !== m.revision ||
    t.finished !== null ||
    now >= t.until ||
    m.kind === "sync" ||
    m.kind === "start"
  )
    return t;
  const next = { ...t, revision: t.revision + 1 };
  if (m.kind === "hint")
    return t.hints.includes(t.step)
      ? t
      : {
          ...next,
          hints: [...t.hints, t.step],
          until: t.until - 15000,
          message: "Hint unlocked · −15s",
        };
  const c = clues(t.seed);
  if (m.value !== [String(c.key), c.switches, c.pin, "vent"][t.step]) {
    const decoy = t.step === 3;
    return {
      ...next,
      until: t.until - (decoy ? 60000 : 30000),
      mistakes: t.mistakes + 1,
      message: decoy
        ? "Decoy! The door loops back here. −60s"
        : "Alarm tripped · −30s. Check the clues and retry.",
    };
  }
  return {
    ...next,
    step: t.step + 1,
    finished: t.step === 3 ? now : null,
    message: [
      "Power restored. The relay board is online.",
      "Circuit stable. The lock now accepts input.",
      "Lock released. Only one route leads outside.",
      "You escaped through the service shaft.",
    ][t.step],
  };
}
export function view(t: Trap, now: number) {
  const c = clues(t.seed);
  return {
    id: t.id,
    revision: t.revision,
    step: t.step,
    digits: c.digits,
    key: t.step > 0 ? c.key : null,
    cells: t.step > 1 ? c.cells : null,
    remaining: Math.max(0, t.until - (t.finished ?? now)),
    won: t.finished !== null,
    hint: t.hints.includes(t.step) ? hints[t.step] : null,
    hintCount: t.hints.length,
    mistakes: t.mistakes,
    message: t.message,
  };
}
export type RoomView = ReturnType<typeof view>;
