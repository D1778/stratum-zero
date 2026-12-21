# Stratum Zero V1 — Prompts for Codex (GPT-6 Astra)

## How to use these

1. Put `AGENTS.md` in the repo root, and this file plus `SETUP.md` in `docs/`. Codex reads
   `AGENTS.md` automatically, so each prompt below stays short and points to its sections.
2. Run **one phase per Codex task**. After each phase:
   - read Codex's summary,
   - run the app yourself and look at the screenshots in `tests/e2e/__screenshots__/`,
   - ask for fixes (templates at the bottom),
   - merge and push.

   Then start the next phase.
3. Pick the newest Astra model you have in the model picker (`/model` in the CLI).
   - **Reasoning effort:** High for Prompt 0, Phase 3 and Phase 5; Medium is fine for the rest.
   - Raise the effort if the output looks careless.
4. Paste each block exactly as written (the text inside the grey box).

---

## Prompt 0 — Read, question, plan (no code)

```
Read AGENTS.md completely. Don't write any code in this task.

1. Restate the product in 5 bullets so I can see you understood it.
2. List anything in AGENTS.md that is ambiguous, contradictory or that you would change, with your reasoning. Don't change anything yet.
3. Give a phase-by-phase plan for Phases 1–7 (listed in docs/PROMPTS.md) with the main files you expect to create in each phase.
4. List every account, API key and environment variable I need to prepare, and the first phase that needs each one.
```

---

## Phase 1 — Scaffold, design system, landing page

```
Follow AGENTS.md. Phase 1: scaffold and landing page.

- Create the Next.js app with pnpm (TypeScript strict, Tailwind v4, ESLint, Prettier, Vitest, Playwright) using the folder structure and package.json scripts in §4. The folder already contains AGENTS.md and docs/. If create-next-app refuses a non-empty folder, scaffold into a temp folder and move the files in.
- Add the design tokens from §5 to globals.css (@theme), load the fonts with next/font, and build the base UI components: Button, Card, Chip, LifeHexagon, Toast.
- Build the landing page (§7 step 1):
  - full-viewport hero with the STRATUM ZERO wordmark and the tagline "Descend. Decode. Demonstrate."
  - the subtle animated background from §5
  - three level cards (§6) with hover, focus and selected states
  - choosing a card sets the sz_level cookie and routes to /sign-up (a stub page for now)
- Add .env.example with a blank DATABASE_URL for Neon and ignore .env.local in Git. The landing page and Phase 1 tests must work without a database or any local database services.

Verify: lint, typecheck, a placeholder unit test, and Playwright screenshots of / at 360×740, 390×844, 768×1024 and 1440×900. Look at the screenshots and fix anything that looks off. Commit as "feat: scaffold and landing page".
```

---

## Phase 2 — Auth and database

```
Follow AGENTS.md. Phase 2: authentication and database.

- Connect to the Neon development database using DATABASE_URL in .env.local. Load the same configuration for migrations and seeding, respecting explicit environment overrides for deployment.
- Set up Drizzle with the full schema in §12 (Better Auth tables + app tables), migrations and a server-only db client. Add the db:generate and db:migrate scripts.
- Set up Better Auth with email + password, GitHub and Google (§3). Build /sign-in and /sign-up in the dark theme, with inline validation and clear error messages.
- After sign-in:
  - create the profile if it's missing
  - apply the sz_level cookie to selectedLevel
  - redirect to /play (a stub showing "Signed in as … / Level …" and a sign-out button)
- Protect /play, /profile, /sprint/* and /api/* (except auth). Admin = email listed in ADMIN_EMAILS.
- If the GitHub or Google keys are missing, hide that button instead of crashing, and tell me.

Verify: unit tests for profile creation and the level cookie; a Playwright test for email sign-up → /play → sign out → sign in; screenshots of the auth pages at 390×844 and 1440×900. Commit.
```

---

## Phase 3 — Question engine, seed content, admin

```
Follow AGENTS.md. Phase 3: questions.

- Implement as pure functions in src/lib/game, each with table-driven Vitest tests:
  - the question Zod schema and types (§9)
  - checkAnswer for each type
  - selectNextQuestion (weights, max 2 of a category in a row, no repeats)
  - option shuffling with a stored permutation
- Write the seed packs content/questions/level-1.json, level-2.json and level-3.json (60 questions each), following every content rule in §9. Run every JavaScript and Python output_prediction snippet and use the real output as the correct option. Current-affairs questions stay draft.
- Write scripts/seed.ts: validate the packs with Zod and upsert them into Postgres (pnpm db:seed). Also seed the badges table from §8.
- Build /admin/questions per §9: filters, player-view preview, edit, publish/retire, and JSON import with a dry-run diff.

Verify: all tests pass, the seed script runs twice without creating duplicates, and you print a count table of questions by level × type × status. Commit.
```

---

## Phase 4 — Arena, scoring, sprints, badges

```
Follow AGENTS.md. Phase 4: the core game loop. Plain transitions for now; the portal and card reveal come in Phase 5.

- Implement the API in §13 for sprints, next, hint, answer and summary:
  - transactions and ownership checks on every write
  - server-side timing exactly as §8 "Timing"
  - rate limiting
  - mini-game runs return a stub that always loses, marked with a TODO
- Implement scoring, streaks, lives and badges exactly as §8, as pure functions with tests (include the worked example).
- Build the Arena on /play:
  - HUD: level, question x/10, life hexagons, score, streak, timer ring
  - renderers for all four question types: Shiki code blocks with line numbers, tappable debugging lines
  - hint button and the keyboard shortcuts in §14
  - feedback states from §10.4
  - resume correctly after a page refresh
- Build /sprint/[id]/summary with the badge reveal.

Verify:
- unit tests for every rule in §8
- an E2E test that plays a full sprint
- an E2E check that /next never contains answer, explanation or hint
- screenshots of each question type and the summary at 390×844 and 1440×900

Commit.
```

---

## Phase 5 — Launch button, portal, card reveal (the signature motion)

```
Follow AGENTS.md. Phase 5: motion. Read §10.1–10.3 carefully. They describe exact behaviour, so build that behaviour, not a generic effect.

- Launch state on /play: the magnetic Begin Descent button, typewriter tagline, level details card and level switcher (§10.1, §7 step 3).
- Portal from Launch to Arena on the same route (§10.2):
  - Canvas 2D sparks and a clip-path reveal driven by the same radius
  - quality tiers with automatic downgrade
  - reduced-motion fallback
  - synthesized sound
- Card reveal before every question (§10.3). The visible timer starts only once the question is fully shown.

Verify:
- capture the Playwright frames from §10.2 (0, 300, 700, 1100, 1500ms) at 1440×900 and 390×844, and inspect them
- in dev, log the average and worst frame time during the portal and report the numbers
- run the flow with prefers-reduced-motion emulated

Then tell me 3 things you'd tweak to make the portal look better and why. Don't make those tweaks until I agree. Commit.
```

---

## Phase 6 — Mini-games and roulette

```
Follow AGENTS.md. Phase 6: mini-games.

- Replace the stub with real mini-game runs following the server rules in §11: weighted difficulty, plausibility checks, one result per run, and resume/abandon handling.
- Build the roulette (§10.5) and the three games binary-blitz, bug-smash and type-sprint, using the shared interface and registry in §11. Each game must:
  - work with touch, mouse and keyboard
  - fit a 360px width
  - for type-sprint, stay usable while the mobile keyboard is open
- Add the dev/test-only forceWin/forceLose hook from §15.

Verify:
- unit tests for the difficulty weights and result validation
- E2E: wrong answer → roulette → win → life kept
- E2E: wrong answer → lose → life lost
- E2E: lives reach 0 → collapsed summary
- screenshots of each game at 390×844 and 1440×900

Commit.
```

---

## Phase 7 — Profile, leaderboard, polish, deploy prep

```
Follow AGENTS.md. Phase 7: finish V1.

- /profile: totals, gold/silver/bronze counts, a special-badge cabinet (locked badges greyed out with how to earn them) and sprint history.
- /leaderboard: per level, all-time and this week, top 50, with my row highlighted.
- Sound toggle, pause menu (Esc), 404 page, loading and error states, page metadata and OG image, and a favicon (the strata "0" mark).
- A full responsive and accessibility pass at every size in §14. Fix every issue you see in the screenshots.
- Deploy prep for Vercel + Neon: a production env checklist in the README, the production migration command, and security headers.

Verify:
- the full test suite
- Lighthouse on / in mobile mode, if Lighthouse is available
- a final README with setup, scripts, env vars, an architecture diagram (Mermaid) and screenshots

Commit and tag v1.0.0.
```

---

## Optional: one-shot run (GPT-6.3 Astra in Persistent mode)

Use this only if you want Codex to build everything in one long run. It uses a lot more of your
plan's usage, and you'll understand the codebase less than if you go phase by phase.

```
Follow AGENTS.md. Build Stratum Zero V1 end to end by working through Phases 1–7 in docs/PROMPTS.md, in order.

After each phase:
- run that phase's verification steps
- commit
- add an entry to CHANGELOG.md

Then move on. If something needs me (API keys, OAuth apps, account setup), stub it behind a clear flag, finish everything else, and list exactly what I need to do at the end. Skip Phase 5's "suggest 3 tweaks" step; list the suggestions in the final report instead. Finish with a report: what was built, how to run it, test results, screenshots and known issues.
```

---

## Fix-up templates (use these between phases)

**Bug**
```
Bug in Stratum Zero: [what happened]. Expected: [what should happen].
Steps: 1) … 2) … 3) …   Screen size / browser: […]
Find the root cause, fix it, add a test that would have caught it, and explain the cause in 2 lines.
```

**Visual tweak** (attach a screenshot)
```
On [page / state], change [element] so that [the look you want]. Keep the AGENTS.md design tokens.
Show before and after screenshots at 390×844 and 1440×900.
```

**Rule change**
```
I want to change this game rule: […]. Update AGENTS.md §8 first, then the code and tests, and tell me which existing data or sprints are affected.
```

**Explain the code to me** (useful for vivas and interviews)
```
Explain how [the portal / scoring / question selection / auth] works in this codebase: the files involved, the flow step by step, and the 3 most important design decisions. Use simple language. Don't change any code.
```