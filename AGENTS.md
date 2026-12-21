# AGENTS.md — Stratum Zero V1

> Project instructions for Codex (GPT-6 Astra). Read this whole file before starting any task.
> It is the source of truth for product rules, design and architecture. If a task prompt
> conflicts with this file, follow this file unless the prompt explicitly says it overrides it.
> Phase prompts live in `docs/PROMPTS.md`; setup notes in `docs/SETUP.md`.

---

## 1. What we're building

**Stratum Zero** is a dark, professional, game-like web app that tests coding and tech knowledge.

The player picks a level (a *stratum*), signs in, presses an animated **Begin Descent** button,
passes through a portal into **the Arena**, and answers random questions one at a time in
**10-question sprints**. Correct answers earn points. A wrong answer sends the player into a
short random **mini-game** to redeem a life. Finishing sprints earns **badges**.

- Tagline: **"Descend. Decode. Demonstrate."**
- Purely web, responsive from 320px to 2560px, works with touch, mouse and keyboard.
- No native app in V1, but keep the backend API-first so a mobile client can reuse it later.

---

## 2. Non-negotiables

1. **The server is authoritative.** Correct answers, explanations and hints never reach the
   client before the answer is submitted (hints only via the hint endpoint). Never include
   `answer`, `explanation` or `hint` in a response for an unanswered question. Never compute
   points on the client.
2. **Timers are enforced on the server** (see §8 "Timing"). Late answers count as timeouts.
3. All API input is validated with **Zod**. All database access goes through **Drizzle** in
   server-only modules (`import "server-only"`).
4. **TypeScript strict mode.** No `any` unless a comment explains why.
5. Every animation respects **`prefers-reduced-motion`**.
6. **Mobile performance:** the portal must hold at least 55 fps on a mid-range Android phone.
   Use the quality tiers in §10.2.
7. Don't add dependencies beyond the stack in §3 without explaining why in your phase summary.
8. **No secrets in the repo.** Use `.env.local`. Keep `.env.example` up to date.

---

## 3. Tech stack

| Concern | Choice |
|---|---|
| Framework | Next.js (latest stable, App Router) + React + TypeScript (strict) |
| Package manager | pnpm |
| Styling | Tailwind CSS v4 (CSS-first `@theme` tokens in `globals.css`) |
| UI animation | Motion (`motion` package, `import { motion } from "motion/react"`) |
| Portal effect | HTML Canvas 2D particle system with additive blending. Switch to WebGL only if Canvas 2D can't meet §10.2, and explain why |
| Mini-games | React + Canvas 2D / DOM, one module per game. No game engine in V1 |
| Code highlighting | Shiki (server-rendered, per-line spans so lines can be tapped) |
| Auth | Better Auth: email + password, GitHub OAuth, Google OAuth, Drizzle adapter |
| Database | PostgreSQL 16+ on Neon (separate development and production databases) + Drizzle ORM + drizzle-kit migrations |
| Validation | Zod |
| Sound | Web Audio API, procedurally synthesized effects (no audio files). Mute toggle saved per user |
| Icons | lucide-react |
| Fonts | `next/font`: Space Grotesk (UI), JetBrains Mono (code, timers, scores) |
| Unit tests | Vitest |
| E2E + visual checks | Playwright |
| Lint / format | ESLint (Next config) + Prettier |
| Hosting | Vercel (app) + Neon (Postgres) |

---

## 4. Repo structure

```
stratum-zero/
├─ AGENTS.md
├─ CHANGELOG.md
├─ docs/ (PROMPTS.md, SETUP.md, DECISIONS.md)
├─ .env.example
├─ drizzle.config.ts
├─ content/questions/              # seed question packs (JSON)
├─ scripts/seed.ts
├─ src/
│  ├─ app/
│  │  ├─ page.tsx                  # landing
│  │  ├─ (auth)/sign-in/ , (auth)/sign-up/
│  │  ├─ play/page.tsx             # launch → portal → arena (ONE client route)
│  │  ├─ sprint/[id]/summary/page.tsx
│  │  ├─ profile/page.tsx
│  │  ├─ leaderboard/page.tsx
│  │  ├─ admin/questions/page.tsx
│  │  └─ api/...                   # route handlers (§13)
│  ├─ components/ (ui/, launch/, portal/, arena/, minigames/)
│  ├─ lib/
│  │  ├─ game/                     # PURE functions: rules.ts, scoring.ts, badges.ts,
│  │  │                            # selection.ts, check-answer.ts, minigame-rules.ts
│  │  ├─ db/ (schema.ts, client.ts, queries/)
│  │  ├─ auth/
│  │  ├─ audio/
│  │  └─ validation/
│  └─ app/globals.css
└─ tests/ (unit/, e2e/, e2e/__screenshots__/)
```

Game rules live as pure functions in `src/lib/game/` so they can be unit-tested and reused
by a future mobile backend.

`package.json` scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:e2e`,
`db:generate`, `db:migrate`, `db:seed`.

---

## 5. Design system

**Mood:** black, professional, cinematic, restrained. Glow is an accent, not everywhere.

**Colour tokens**

| Token | Value | Use |
|---|---|---|
| `--bg` | `#050607` | page background |
| `--surface` | `#0D1115` | cards |
| `--surface-2` | `#11161B` | raised elements, buttons |
| `--border` | `#1C232B` | hairlines |
| `--text` | `#E6EDF3` | primary text |
| `--text-muted` | `#8B98A5` | secondary text |
| `--portal-cyan` | `#00E0B8` | primary accent |
| `--portal-blue` | `#0096FF` | secondary accent |
| `--portal-green` | `#0B6E4F` | deep accent |
| `--success` | `#2BD67B` | correct |
| `--danger` | `#FF4D5E` | wrong |
| `--warning` | `#FFB020` | timer low |
| `--bronze` / `--silver` / `--gold` | `#C67B3B` / `#C0C7D0` / `#F5C542` | badge tiers |

**Typography:** Space Grotesk 400/500/700 for UI. JetBrains Mono for code, timers and scores.
Type scale 12/14/16/20/24/32/48/64, with `clamp()` on the hero.

**Shape and spacing:** 4px grid. 12px radius on cards, full pill on buttons and chips.

**Motion:** default easing `cubic-bezier(0.22, 1, 0.36, 1)`. Micro-interactions 150–250ms.
Scene transitions 600–1700ms.

**Background:** very faint film grain plus a slow-moving dark radial gradient. No busy patterns.

**Badges and logo:** SVG drawn in code (hexagon / layered-strata motif, a "0" glyph for the
logo). Original art only.

---

## 6. Levels (strata)

| Level | Name | Plain label | Base points | Time multiplier |
|---|---|---|---|---|
| 1 | Stratum I — Surface | Easy | 10 | 1.0 |
| 2 | Stratum II — Core | Medium | 20 | 0.85 |
| 3 | Stratum III — Abyss | Hard | 30 | 0.7 |

All three are selectable in V1 (no locking). Always show the plain label (Easy / Medium /
Hard) next to the stratum name.

---

## 7. User flow

1. **Landing (`/`):** hero with the **STRATUM ZERO** wordmark, the tagline and three level
   cards. Choosing a card stores the `sz_level` cookie (1|2|3) and goes to `/sign-up`, or to
   `/play` if already signed in.
2. **Auth (`/sign-in`, `/sign-up`):** email + password, "Continue with GitHub", "Continue with
   Google". After auth, apply `sz_level` to `profile.selectedLevel` and redirect to `/play`.
3. **Launch state (`/play`):** magnetic **Begin Descent** button, typewriter tagline, a details
   card for the selected level (10 questions, 3 lives, time per question type, badges on offer)
   and a small level switcher.
4. **Portal transition** from Launch to Arena, on the same route with no navigation, so the
   transition is seamless (§10.2).
5. **Arena:** card reveal → question → answer → feedback. Correct: points + explanation.
   Wrong: explanation → mini-game roulette → mini-game. Then the next question.
6. After 10 questions or 0 lives: **`/sprint/[id]/summary`** with score, accuracy, an animated
   badge reveal, and **Next sprint** / **Profile** buttons.
7. **`/profile`:** totals, badge cabinet, sprint history.
   **`/leaderboard`:** top 50 per level, all-time and this week.

---

## 8. Game rules

**Sprint:** 10 questions, 3 lives, one level. One active sprint per user.

### Points for a correct answer

```
base        = LEVEL_BASE[level]                       // 10 / 20 / 30
timeBonus   = round(base * 0.5 * remainingMs / limitMs)
streak      = consecutive correct answers INCLUDING this one
streakMult  = streak >= 6 ? 2 : streak >= 3 ? 1.5 : 1
hintPenalty = hintUsed ? round(base * 0.25) : 0
points      = max(0, round((base + timeBonus) * streakMult) - hintPenalty)
```

Worked example: Level 2, 60% of time remaining, third correct answer in a row, no hint
→ timeBonus = round(20 × 0.5 × 0.6) = 6 → round((20 + 6) × 1.5) = **39 points**.

### Wrong answer or timeout

- Streak resets to 0 and the question scores 0 points.
- The player must play a mini-game (§11):
  - **Win:** keep the life and earn `round(base * 0.5)` redemption points (no multiplier).
    The streak stays at 0.
  - **Lose or abandon:** lose 1 life.
- At 0 lives the sprint ends with status `collapsed`.
- **Completed** means all 10 questions are resolved with at least 1 life left.

### Hints

One hint per question. Using it applies the 25% penalty if the answer is then correct.

### Timing

- Time limits (seconds) before the level multiplier: `mcq` 30, `output_prediction` 45,
  `debugging` 60, `case_study` 90. The final limit is `round(limit × levelMultiplier)`.
- The server records `servedAt` when `/next` delivers the question.
- `REVEAL_ALLOWANCE_MS = 2500` covers the card-reveal animation, and `GRACE_MS = 2000` covers
  network delay.
- `effectiveElapsed = max(0, answeredAt − servedAt − REVEAL_ALLOWANCE_MS)`
- `remainingMs = max(0, limitMs − effectiveElapsed)`
- If `effectiveElapsed > limitMs + GRACE_MS`, the answer is a timeout.
- The client's visible timer starts only when the question is fully visible.

### Sprint badge (completed sprints only)

- **Gold:** 9–10 correct
- **Silver:** 7–8 correct
- **Bronze:** 5–6 correct
- **No badge:** fewer than 5

Store the tier on the sprint (`badgeTier`).

### Special badges (each awarded once per user)

| Key | Name | Rule |
|---|---|---|
| `first-descent` | First Descent | Complete your first sprint |
| `flawless` | Flawless | 10/10 correct in a sprint, no hints |
| `bug-slayer` | Bug Slayer | 5 debugging questions correct in a row (across sprints) |
| `comeback` | Comeback | Win 3 mini-games in one sprint |
| `abyss-walker` | Abyss Walker | Complete a Stratum III sprint |
| `lightspeed` | Lightspeed | 5 correct answers in one sprint, each with ≥ 75% of time remaining |

Badge logic is a pure function `evaluateBadges(context)` with unit tests.

---

## 9. Question system

### Types in V1

| Type | Category shown on the reveal card | What the player does |
|---|---|---|
| `mcq` | Tech GK / Current Affairs / Concepts | Pick 1 of 4 options |
| `output_prediction` | Predict the Output | Read a code snippet, pick 1 of 4 outputs |
| `debugging` | Debug | Read a snippet with line numbers, tap the buggy line |
| `case_study` | Case Study | Read an 80–150 word scenario, pick 1 of 4 options |

### Question shape (TypeScript type + matching Zod schema)

```ts
type Question = {
  id: string;                         // slug, e.g. "l1-mcq-http-404"
  level: 1 | 2 | 3;
  type: "mcq" | "output_prediction" | "debugging" | "case_study";
  category: "tech_gk" | "current_affairs" | "concepts" | "output" | "debug" | "case_study";
  prompt: string;                     // markdown
  scenario?: string;                  // case_study only
  code?: { language: "javascript" | "typescript" | "python" | "java" | "c" | "sql"; source: string };
  options?: string[];                 // exactly 4 for mcq / output_prediction / case_study
  answer: { optionIndex: number } | { line: number };
  explanation: string;                // teaches something, 1–3 sentences
  hint?: string;
  tags: string[];
  status: "draft" | "published" | "retired";
  asOf?: string;                      // YYYY-MM-DD, required for current_affairs
  expiresAt?: string;                 // YYYY-MM-DD, required for current_affairs (default asOf + 180 days)
};
```

Answer checking goes through `checkAnswer(question, submission, optionOrder)` per type. Keep
`type` as a Postgres enum so a future `code_challenge` type is a single migration.

### Selection: `selectNextQuestion(user, sprint)` (server)

- Only `published` questions for the sprint's level that haven't expired.
- Exclude questions this user has already seen. If the pool runs out, allow repeats,
  least-recently-seen first.
- Category weights: `tech_gk` 25, `concepts` 15, `output` 20, `debug` 20, `case_study` 10,
  `current_affairs` 10. Renormalize if a category is empty.
- The same category never appears more than 2 times in a row.
- Option order is shuffled every time a question is served. Store the permutation in
  `sprint_items.optionOrder` so checking still works.

### Seed content (`content/questions/level-{1,2,3}.json`, 60 questions each)

- Spread across types using the weights above.
- Use stable, verifiable facts only. No obscure trivia. Every explanation should teach something.
- Code snippets are at most 15 lines and runnable as written (apart from the deliberate bug).
  Languages: JavaScript, Python, Java, C, SQL.
- **Level 1:** fundamentals (data types, loops, HTTP basics, Git basics, HTML/CSS, simple SQL).
- **Level 2:** intermediate (closures, async/await, SQL joins, REST, OS basics, Docker basics,
  Big-O).
- **Level 3:** advanced (concurrency, event loop ordering, memory/pointers in C, complexity
  trade-offs, security pitfalls such as SQL injection and XSS, system design trade-offs).
- **Current affairs:** you can't verify current news, so write only 3 per level, set
  `status: "draft"` and `asOf` to today's date, and end each explanation with
  "(Owner: verify before publishing)". Everything else is `published`.
- For every JavaScript and Python `output_prediction`, **run the snippet** and record the real
  output as the correct option.

### Admin (`/admin/questions`)

- Access only for emails listed in `ADMIN_EMAILS`.
- Table with filters (level, type, status, category).
- Preview each question exactly as players see it, with the answer shown.
- Edit, publish and retire questions.
- Import JSON packs with Zod validation and a dry-run diff before writing.

---

## 10. Motion specs

These sections describe **behaviour**. Build to the behaviour, not a generic effect. Check the
motion by capturing Playwright frames at the timestamps listed.

### 10.1 Magnetic launch button ("Begin Descent")

- **Size and shape:** pill, 220×64 on desktop. On mobile, full width minus 32px, max 320px.
- **Border:** 1.5px conic gradient (cyan → blue → green → cyan) rotating once every 4s.
  Fill `--surface-2`. Label in JetBrains Mono, uppercase, letter-spacing 0.2em.
- **Idle:** soft outer glow pulsing (opacity 0.6 → 1 → 0.6) over 3s.
- **Magnetic** (`pointer: fine` only): within 140px of the centre, the button moves toward the
  pointer by up to 14px and the label by up to 6px (parallax). Use a spring with stiffness 150
  and damping 15, and spring back when the pointer leaves.
- **Touch** (`pointer: coarse`): no magnetism, just a gentle ±4px float over 4s.
- **Press:** scale to 0.96 for 120ms, then start the portal. Ignore repeat clicks.
- **Typewriter tagline** above the button: 40ms per character with a blinking caret (1s cycle).
  Runs once per visit.

### 10.2 Portal transition (the signature moment)

In words: a spinning ring of sparks cuts a circular hole in the screen, and the Arena is
visible through the hole. The ring is centred on the viewport.

| Time | What happens |
|---|---|
| 0–250ms | The button collapses to a bright point (scale → 0, glow up), with a small white-cyan flash at the centre |
| 250–1350ms | Ring radius `R` grows from 8px to `0.5 × hypot(vw, vh) + 40px` (easeInOutCubic). The ring wobbles: `R × (1 + 0.025 × noise(angle, t))` |
| 1350–1700ms | Spawning stops, remaining sparks fly outward and fade, the clip-path is removed, and the Launch scene and canvas unmount |

**Sparks**

- Spawned continuously on the ring's circumference. The count per frame is proportional to
  the circumference, capped by the quality tier.
- Each spark starts at a random angle and moves **clockwise along the ring** at 2–6 px/frame,
  with an outward drift of 0–1.5 px/frame.
- Lifetime 250–700ms. Size 1–2.5px (scaled for device pixel ratio).
- Colour mix: 45% cyan, 35% blue, 15% green, 5% near-white.
- Draw each spark as a short streak through its last 3 positions, using additive blending
  (`globalCompositeOperation = "lighter"`).
- The canvas sits above the Arena, so **clear it every frame** and keep it transparent. Trails
  come from the streaks, not from painting over the canvas.

**Reveal**

- The Arena container sits underneath with `clip-path: circle(R − 6px at 50% 50%)`, updated
  every frame from the **same `R`**.
- Outside the circle the Launch scene stays visible and dims from 0% to 40% black as the ring
  grows.
- A soft 24px inner glow runs along the inside edge of the ring.

**Sound:** a low whoosh (noise sweep through a filter, 200 → 2000 Hz over 1.2s) plus quiet
crackles (random short noise bursts). Respects mute.

**Quality tiers**

| Tier | When | Spark cap | Device pixel ratio cap |
|---|---|---|---|
| High | Desktop, `hardwareConcurrency ≥ 8` | 2000 | 2 |
| Medium | Everything else | 1000 | 2 |
| Low | Width < 768, `hardwareConcurrency ≤ 4`, or Save-Data on | 500 | 1.5 |

Drop one tier automatically if frame time stays above 22ms (below ~45 fps) for 10 frames in
a row.

**Reduced motion:** no particles. A 300ms cross-fade with a static glowing ring outline at 60%
radius.

**Acceptance check:** Playwright frames at 0, 300, 700, 1100 and 1500ms, at 1440×900 and
390×844. The ring must be centred and visible, and the Arena visible inside the ring from
700ms. In dev, log the average and worst frame time to the console.

### 10.3 Card reveal (before each question)

1. Five face-down cards (dark backs with thin strata lines and the "0" glyph) fan out from
   the centre (300ms).
2. They shuffle twice (2 × 250ms).
3. One card flies to the centre and scales from 1 to 1.35 (300ms).
4. It flips (`rotateY` 0 → 180°, 450ms) to show the category name and icon with a category
   accent colour, and holds for 350ms.
5. It shrinks into the question's header chip while the question fades in (250ms).

The whole reveal takes at most 2s. A tap, click or Space skips it. With reduced motion, the
chip appears instantly.

### 10.4 Feedback

- **Correct:** the option border turns `--success`, a "+points" counter rolls up in JetBrains
  Mono, a short rising chime plays, and the explanation slides up.
- **Wrong:** a 6px shake ×3 (200ms), the correct option is highlighted, a low thud plays, the
  explanation shows, then a "Redeem your life" button leads to the roulette.
- **Lives:** three small hexagons in the HUD. Losing one cracks and fades it.

### 10.5 Mini-game roulette

A slot-machine reel cycles game names for 1.2s and slows down onto the game the server chose.
A difficulty chip (Easy / Medium / Hard) then flips in. The game starts after a 3-2-1 countdown,
or immediately if the player presses Start.

---

## 11. Mini-games

**Shared interface**

```ts
export type MiniGameDifficulty = "easy" | "medium" | "hard";
export interface MiniGameProps {
  difficulty: MiniGameDifficulty;
  seed: number;                                   // from the server, makes runs reproducible
  onFinish: (r: { won: boolean; score: number; durationMs: number }) => void;
}
```

- A registry in `src/components/minigames/registry.ts` maps each `gameKey` to its component
  and metadata (name, one-line rules).
- Each game runs: one-line rules screen → 3-2-1 → play → result.
- Each game lasts at most 60s, works with touch, mouse and keyboard, and fits a 360px width.

### V1 games

1. **`binary-blitz`**
   - A decimal target is shown, and the player toggles bit buttons to match it.
   - 3 rounds, each with its own timer: Easy 4 bits / 20s, Medium 6 bits / 18s,
     Hard 8 bits / 15s.
   - Win = all 3 rounds solved.
2. **`bug-smash`**
   - Lines of code scroll upward. Some contain a bug, taken from a curated list of about 60
     buggy and clean line pairs across JavaScript and Python.
   - Tap the buggy lines before they leave the top.
   - Easy: 40 px/s, need 5 hits. Medium: 60 px/s, 7 hits. Hard: 85 px/s, 9 hits.
   - Lose on 3 wrong taps or 3 missed bugs. Time limit 45s.
3. **`type-sprint`**
   - Type the shown snippet exactly. Case and whitespace matter, except trailing spaces.
   - Easy: 1 line, ≤ 30 characters, 25s. Medium: 2 lines, ≤ 60 characters, 30s.
     Hard: 3 lines, ≤ 100 characters, 35s.
   - Each character is highlighted as you type.
   - On mobile, focus a hidden textarea so the on-screen keyboard opens, and keep the layout
     usable with the keyboard open.

### Server rules

- On a wrong answer or timeout, create a `minigame_runs` row. The game is chosen uniformly from
  the three. Difficulty is weighted by level: L1 easy 60 / medium 30 / hard 10, L2 30/50/20,
  L3 10/40/50.
- Return `{ runId, gameKey, difficulty, seed }`.
- The result endpoint accepts `{ won, score, durationMs }`. Reject it if:
  - `durationMs < 3000` or `durationMs > 90000`,
  - it differs from the server-measured time by more than 5s, or
  - the run already has a result.

  This is basic plausibility only. Full anti-cheat is out of scope for V1.
- If a run has had no result for 90s, it counts as a loss.

---

## 12. Data model (Drizzle, Postgres)

Use hosted Neon PostgreSQL from Phase 2 onward. Run Next.js locally without a local database
server. Read `DATABASE_URL` from `.env.local` for development, including migrations and seeding.
Keep production credentials separate. See [the database decision](docs/DECISIONS.md).

Better Auth owns its own tables (`user`, `session`, `account`, `verification`). Generate them
with its Drizzle adapter. The app tables are:

| Table | Columns (main) |
|---|---|
| `profiles` | `userId` (pk, fk), `displayName`, `selectedLevel` smallint default 1, `totalPoints` int default 0, `soundEnabled` bool default true, `createdAt` |
| `questions` | `id` text pk, `level`, `type` enum, `category` enum, `prompt`, `scenario`, `codeLanguage`, `codeSource`, `options` jsonb, `answer` jsonb, `explanation`, `hint`, `tags` text[], `status` enum, `asOf` date, `expiresAt` date, `createdAt`, `updatedAt`. Index (`level`, `status`, `category`) |
| `sprints` | `id` uuid, `userId`, `level`, `status` enum (active, completed, collapsed, abandoned), `livesLeft` default 3, `score`, `correctCount`, `streak`, `hintsUsed`, `minigamesWon`, `badgeTier` enum null, `startedAt`, `endedAt`. Partial unique index: one `active` sprint per user. Index (`level`, `endedAt`) |
| `sprint_items` | `id` uuid, `sprintId`, `position` 1–10, `questionId`, `optionOrder` jsonb, `servedAt`, `answeredAt`, `submission` jsonb, `isCorrect`, `timedOut`, `hintUsed`, `points`. Unique (`sprintId`, `position`) |
| `minigame_runs` | `id` uuid, `sprintItemId` unique, `gameKey`, `difficulty`, `seed` int, `startedAt`, `finishedAt`, `won`, `score` |
| `badges` | `key` pk, `name`, `description` (seeded from the special badge table in §8) |
| `user_badges` | `userId`, `badgeKey`, `sprintId`, `awardedAt`. Unique (`userId`, `badgeKey`) |

"Seen" questions are worked out from `sprint_items`. Leaderboards are plain Postgres queries
in V1.

---

## 13. API

All routes are JSON route handlers under `/api`. Every route needs a session except the auth
routes. Every write runs in a transaction and checks that the sprint belongs to the current
user.

| Method | Path | Request → Response |
|---|---|---|
| POST | `/api/sprints` | `{level}` → `{sprintId}`. Returns the existing active sprint if it's at the same level; abandons an active sprint at another level |
| GET | `/api/sprints/:id` | Full state for resuming: lives, score, position, streak, current item, pending mini-game run |
| POST | `/api/sprints/:id/next` | → `{itemId, position, question (no answer / explanation / hint), timeLimitMs}`. Idempotent: an unanswered current item is returned again with the same `servedAt`. Returns 409 while a mini-game is pending |
| POST | `/api/sprints/:id/hint` | `{itemId}` → `{hint}` |
| POST | `/api/sprints/:id/answer` | `{itemId, submission: {optionIndex} or {line}}` → `{correct, correctAnswer, explanation, points, score, livesLeft, streak, minigame?: {runId, gameKey, difficulty, seed}, sprintEnded}` |
| POST | `/api/minigames/:runId/result` | `{won, score, durationMs}` → `{livesLeft, redemptionPoints, score, sprintEnded}` |
| GET | `/api/sprints/:id/summary` | → summary, `badgeTier`, newly awarded special badges |
| GET / PATCH | `/api/me` | Profile, badges and stats / update `selectedLevel`, `displayName`, `soundEnabled` |
| GET | `/api/leaderboard?level=1&range=all\|week` | Top 50 + the current user's rank |
| GET / POST / PATCH | `/api/admin/questions...` | Admin only (§9) |

Rate-limit the `answer`, `hint` and `next` endpoints to 10 requests per 10s per user. An
in-memory limiter is acceptable for V1; leave a comment noting it's per instance on Vercel.

---

## 14. Responsiveness and accessibility

- **Test sizes:** 360×740, 390×844, 768×1024, 1024×768, 1440×900, 1920×1080. No horizontal
  page scroll at 320px.
- **Layout:** touch targets ≥ 44px. Options stacked on mobile, 2×2 grid at ≥ 1024px.
- **Code blocks:** horizontal scroll and line numbers; 13px font on mobile, 14px on desktop.
  Debugging lines are full-width tappable rows with clear hover, focus and selected states.
- **Keyboard:** 1–4 select an option, Enter submits, H opens the hint, Space skips the reveal,
  Esc opens the pause menu.
- **Screen readers and contrast:**
  - Announce results with `aria-live="polite"`.
  - Visible 2px cyan focus rings.
  - WCAG AA contrast.
  - Never rely on colour alone: use icons for correct and wrong too.
- **iOS:** respect safe-area insets.

---

## 15. Verification (do this before calling a phase done)

- `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm test:e2e` all pass.
- **Unit tests** cover:
  - the scoring formula (table-driven, including the worked example in §8)
  - streak multipliers and the hint penalty
  - lives and mini-game outcomes
  - every badge rule
  - selection (no repeats, max 2 of a category in a row, weights)
  - answer checking with shuffled options
  - timeout calculation
- **E2E happy path:** sign up → choose a level → launch → portal → answer correctly → answer
  wrongly → win the mini-game → finish the sprint → see the badge. To force mini-game results
  in tests, add a hook that exposes `window.__sz.forceWin()` / `forceLose()` only when
  `NODE_ENV !== "production"` and the URL has `?sz_test=1`.
- **E2E security check:** the JSON from `/next` never contains `answer`, `explanation` or `hint`.
- **Visual check:** Playwright screenshots of every page and state at 390×844 and 1440×900,
  saved to `tests/e2e/__screenshots__/`. **Look at them and fix layout problems before
  finishing.** For motion, capture the frames listed in §10.

---

## 16. How to work

- Start every task by reading this file and posting a short plan (bullets) before editing.
- Work only on the phase in the current prompt.
- At the end of each phase, commit with a conventional commit message (`feat(arena): ...`) and
  add an entry to `CHANGELOG.md`.
- Send a short progress update when you finish a sub-step or change direction. Skip updates
  when nothing has changed.
- If something is blocked (missing env var, missing OAuth keys), finish everything else and
  put the blocked part behind a clearly named flag or stub. Then list exactly what the owner
  must provide.
- Don't change the stack, the rules in §8 or the design tokens on your own. If you think
  something here is wrong, say why and propose the change. Record agreed changes in
  `docs/DECISIONS.md` and update this file.
- End each phase with: what was built, how to run it, test results, the screenshots taken, and
  known issues.

---

## 17. Out of scope for V1 (V2 backlog)

- `code_challenge` questions with hidden tests (self-hosted Judge0 or Piston)
- AI-generated current-affairs questions from RSS feeds, with an admin review queue
- Redis for leaderboards and rate limiting at scale
- Daily Rift: one shared daily challenge with shareable results
- 1v1 real-time duels (WebSockets)
- WebGL / shader upgrade for the portal
- PWA install and a native mobile app
- More mini-games: Bracket Drop, Packet Runner, Stack Memory