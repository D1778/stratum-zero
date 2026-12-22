# Stratum Zero

A coding and technology quiz built with Next.js, TypeScript, Better Auth and Neon PostgreSQL.

![Choose your difficulty](tests/e2e/__screenshots__/landing-1440x900.jpg)

## Run Phase 6

Use Node.js 24 and pnpm 11. From the project root, run `pnpm install --no-frozen-lockfile`.
On Windows PowerShell, use `pnpm.cmd` if PowerShell blocks the script shim.

1. For a new checkout, copy `.env.example` to `.env.local`. Preserve an existing local file.
2. Set `DATABASE_URL` to a **direct development** Neon PostgreSQL connection and generate a private `BETTER_AUTH_SECRET` with at least 32 random bytes. See [the setup guide](docs/SETUP.md).
3. Keep both local URLs at `http://localhost:3000`. Add the GitHub and Google client IDs and secrets to enable those buttons. Each provider needs its own callback from the table below.
4. Set `ADMIN_EMAILS` to a comma-separated list. For admin access, sign in with a provider that verifies your listed email address. Email and password registration alone does not verify ownership.

| Provider | Local authorization callback                     |
| -------- | ------------------------------------------------ |
| GitHub   | `http://localhost:3000/api/auth/callback/github` |
| Google   | `http://localhost:3000/api/auth/callback/google` |

```sh
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Choose a level and register or sign in.
The level is saved to your profile when you authenticate. Choose Begin Descent to enter the Arena. Refreshing restores the question, server clock and feedback.
Select an option with 1–4, press Enter to submit, H to use a hint or Esc for the menu. The timer keeps running in the menu. Selecting a different level and starting a sprint abandons the previous one. A wrong answer or timeout opens a chance to redeem one life. Signed-in administrators can open [Manage questions](http://localhost:3000/admin/questions).

## Mini-games

Choose **Redeem your life** to spin the reel. Wait for the countdown or press Start. Win to keep your life and earn 5, 10 or 15 points according to level. Losing, forfeiting or leaving a run unresolved for 90 seconds costs one life. The 90 seconds begin when the server creates the run and include reading the explanation. The next server interaction settles an expired run. A same-tab refresh restores the board without resetting the deadline.

- **Binary Blitz** uses the bit buttons or number keys to match three targets.
- **Bug Smash** uses taps or the numbered shortcuts to catch JavaScript and Python syntax errors. Three misses or three wrong taps end the game.
- **Type Sprint** checks each character, including indentation and capitalization. Tap the snippet to reopen the keyboard.

The animated scanners pause during mini-games. If you prefer a still background, enable reduced motion in your device settings.

| Preview | Phone | Desktop |
| --- | --- | --- |
| Roulette | [390 × 844](tests/e2e/__screenshots__/mini-roulette-390x844.jpg) | [1440 × 900](tests/e2e/__screenshots__/mini-roulette-1440x900.jpg) |
| Binary Blitz | [390 × 844](tests/e2e/__screenshots__/mini-binary-blitz-390x844.jpg) | [1440 × 900](tests/e2e/__screenshots__/mini-binary-blitz-1440x900.jpg) |
| Bug Smash | [390 × 844](tests/e2e/__screenshots__/mini-bug-smash-390x844.jpg) | [1440 × 900](tests/e2e/__screenshots__/mini-bug-smash-1440x900.jpg) |
| Type Sprint | [390 × 844](tests/e2e/__screenshots__/mini-type-sprint-390x844.jpg) | [1440 × 900](tests/e2e/__screenshots__/mini-type-sprint-1440x900.jpg) |
| Out of lives | [390 × 844](tests/e2e/__screenshots__/mini-collapsed-390x844.jpg) | [1440 × 900](tests/e2e/__screenshots__/mini-collapsed-1440x900.jpg) |

No migration is needed for an existing Phase 5 database. The result score and duration use the existing JSON data column. Run `pnpm test:e2e redemption.spec.ts` with a disposable test database. The forced outcome controls are available only in development on `/play?sz_test=1` while a mini-game is running.

## Motion

[Desktop portal at 700 ms](tests/e2e/__screenshots__/portal-1440x900-0700.jpg) · [Mobile portal at 700 ms](tests/e2e/__screenshots__/portal-390x844-0700.jpg) · [Card face](tests/e2e/__screenshots__/portal-390x844-face.jpg) · [Reduced motion](tests/e2e/__screenshots__/portal-390x844-reduced.jpg)

On `/play`, switch levels to compare timers and badges. The sound button saves your preference to your profile. Begin Descent opens the Arena on the same page. Tap, click or press Space to skip the card deal. The visible countdown starts when the question appears. Refreshing an open question resumes its server clock without replaying the deal.

Turn on reduced motion in your system settings for a short cross-fade and immediate category chips. In development the browser console logs `[portal]` with the quality tier and average and worst frame times. The renderer lowers its particle budget after ten consecutive frames over 22 ms.

Run `pnpm test:e2e motion.spec.ts` with the test database configured below. The test uses a temporary account and intercepts sprint requests with fixed sample questions. It logs real-time measurements separately from the controlled screenshots at 0, 300, 700, 1100 and 1500 ms. Look for `portal-*.jpg` under `tests/e2e/__screenshots__/`.

## Question bank

Filter by level, type, category or status. Search also matches code, tags and IDs. Select a question to see the correct response and explanation. Use Edit to update its fields and answer. Review the nine current-affairs drafts against the [Node.js 24](https://nodejs.org/en/blog/release/v24.0.0), [Python 3.14](https://www.python.org/downloads/release/python-3140/) and [PostgreSQL 18](https://www.postgresql.org/about/press/presskit18/) release notes. Remove the review note, confirm dates, and publish only after verification.

Use **Import JSON** with a question array like [level 1](content/questions/level-1.json). Expand each changed ID to inspect old and new fields before applying. Missing IDs are left untouched. For current affairs the expiry defaults to 180 days after the reference date. The server rejects a stale comparison.

Each level has 27 published multiple-choice questions, 12 output predictions, 12 debugging tasks, six case studies and three draft multiple-choice questions. The seed command also installs six special badges. It updates matching IDs from disk, so avoid rerunning it over edits you want to keep.

## Database

The Drizzle migrations in `drizzle/` are versioned. Use `pnpm db:generate` after schema edits, review the SQL, then run `pnpm db:migrate`. The migration runner respects explicitly supplied environment variables. Keep development and production databases separate. Use a direct URL for migrations and a pooled URL for the deployed app.

## Verify

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

Playwright uses port 3100. Run it with a **migrated development or test database**. Each email test creates a unique temporary user and removes it afterward. Provider checks inspect authorization URLs and stop before account consent. Test real OAuth logins manually on port 3000. Use `PLAYWRIGHT_PRODUCTION=1` to test a built release, or set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to an installed Chrome executable.

[View mobile and desktop screenshots](tests/e2e/__screenshots__/).
