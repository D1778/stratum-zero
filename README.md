# Stratum Zero

Practise coding, race the clock in a technical quiz, or invite a friend to a penalty shootout. Stratum Zero combines short practice sessions with longer coding challenges, saved progress and multiplayer rooms.

[Open Stratum Zero](https://stratum-zero.vercel.app) · [Features](#features) · [Tech stack](#tech-stack) · [Data storage](#data-storage) · [Local setup](#run-stratum-zero) · [Testing](#verify)

![Stratum Zero difficulty selection](tests/e2e/__screenshots__/landing-1440x900.jpg)

## Features

| Start here                                                       | What you can do                                                                                                                   |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| [Classic Descent](https://stratum-zero.vercel.app/play)          | Pick a level and answer timed questions. After a miss, try a mini-game to save a life or spend the life and move on.              |
| [Code Arena](https://stratum-zero.vercel.app/studio/code)        | Filter challenges by topic and difficulty, run code against test cases and review submissions.                                    |
| [Saved challenges](https://stratum-zero.vercel.app/studio/saved) | Revisit bookmarked problems from any signed-in device. Unsubmitted drafts stay in the original browser.                           |
| [Quiz Battle](https://stratum-zero.vercel.app/studio/battle)     | Find an opponent or invite up to seven friends. Everyone answers the same question before the room advances or the timer expires. |
| [1v1 Sports](https://stratum-zero.vercel.app/studio/sports)      | Win the toss to choose your starting role in football or cricket. Swap roles after each play.                                     |
| [AI Mentor](https://stratum-zero.vercel.app/studio/mentor)       | Get practice recommendations and, when Gemini is configured, resume a saved tutoring conversation.                                |
| [Community](https://stratum-zero.vercel.app/studio/community)    | Search discussions, follow members, reply and bookmark threads. Find saved discussions under **Community → Saved**.               |

## Tech stack

| Layer                | Technologies                                                  | Purpose                                                                  |
| -------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Web application      | Next.js 16 App Router, React 19, TypeScript                   | Pages, interactive components, server actions and API routes             |
| Interface            | Tailwind CSS 4, custom CSS, Motion, Lucide React              | Responsive layouts, animation and icons                                  |
| Game experience      | Canvas, Web Audio, browser storage                            | Visual effects, sound and same-tab game recovery                         |
| Server               | Node.js 24, Zod                                               | Validate input, enforce deadlines and calculate scores                   |
| Authentication       | Better Auth, Google and GitHub OAuth                          | Email and password sign-in, linked accounts and sessions                 |
| Database             | Neon PostgreSQL, Drizzle ORM, Drizzle Kit                     | Relational storage, transactions and versioned migrations                |
| Coding tools         | CodeMirror, Shiki, QuickJS, SQL.js                            | Code editing, syntax highlighting, JavaScript execution and SQL practice |
| Optional services    | Gemini 3.1 Flash-Lite, Judge0 CE                              | AI tutoring and additional programming languages                         |
| Quality and delivery | Vitest, Playwright, ESLint, Prettier, pnpm 11, GitHub, Vercel | Testing, formatting, dependency management and deployment                |

## Architecture

```mermaid
flowchart TD
    Browser["Browser · React, Motion, Canvas and Web Audio"] --> App["Next.js App Router on Vercel"]
    App --> Auth["Better Auth · email, GitHub and Google"]
    App --> API["Session checks and Zod validation"]
    API --> Rules["Question selection, scoring and badges"]
    API --> Data["Drizzle queries and transactions"]
    Auth --> Data
    API --> Mentor["Gemini tutor (optional)"]
    API --> Judge["Judge0 (optional)"]
    Data --> Neon["Neon PostgreSQL"]
```

The browser receives a shuffled question without the answer key. Server transactions lock the player profile before changing a sprint. The server checks deadlines and awards points. The rate limiter for answers, hints and new questions is per server instance. Mini-game outcomes receive timing and score plausibility checks.

## Data storage

The Next.js server connects to **Neon PostgreSQL** through Drizzle. Vercel hosts the application. The database selected by the server environment holds the account records.

| Location                                                | What it stores                                                                                                                               |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `user`, `account`, `session`, `verification`            | Better Auth identities, linked providers, sessions and verification records                                                                  |
| `profiles`, `badges`, `user_badges`                     | Display names, preferences, points and badge awards                                                                                          |
| `questions`, `sprints`, `sprint_items`, `minigame_runs` | Question bank, sprint progress, answers and redemption attempts                                                                              |
| `code_attempts`, `studio_work`                          | Submitted source and results, challenge bookmarks, learning progress, interview notes, follows, votes and saved discussions                  |
| `studio_posts`                                          | Discussions and replies visible to signed-in Studio members                                                                                  |
| `mentor_chats`                                          | Saved mentor conversations associated with the signed-in account                                                                             |
| `battle_rooms`                                          | Temporary participants, moves and standings. Finished rooms expire after ten minutes. Expired records are cleaned up when rooms are created. |
| Browser local storage                                   | Unsubmitted code drafts by account, challenge and language, plus visual preferences                                                          |
| Browser session storage and cookies                     | Tab-specific game state and room references in session storage, plus session and level cookies                                               |

**What syncs across devices?** Saving a challenge syncs the bookmark. Submit your solution to keep a copy of the code in your account history. Clearing browser data can erase drafts. SQL practice uses a temporary in-browser database.

**External processing.** When enabled, Gemini receives the question and recent chat context. Judge0 receives source code and test inputs for supported remote languages. Keep credentials, personal records and confidential code out of submissions, community posts and chat messages.

See the [application schema](src/lib/db/schema.ts), [authentication schema](src/lib/db/auth-schema.ts) and [migrations](drizzle/) for field definitions.

## Run Stratum Zero

> Keep `.env.local` out of Git. Use a separate development database and store production secrets in the hosting environment. Only public configuration belongs in `NEXT_PUBLIC_` variables.

Use Node.js 24, pnpm 11 and hosted Neon PostgreSQL. From the project root, run `pnpm install --frozen-lockfile`.
On Windows PowerShell, use `pnpm.cmd` if PowerShell blocks the script shim.

1. For a new checkout, copy `.env.example` to `.env.local`. Preserve an existing local file.
2. Set `DATABASE_URL` to a **direct development** Neon PostgreSQL connection and generate a private `BETTER_AUTH_SECRET` with at least 32 random bytes. See [the setup guide](docs/SETUP.md).
3. Keep `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` at `http://localhost:3000`. Add the GitHub and Google client IDs and secrets to enable those buttons. Each provider needs its own callback from the table below.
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

## Studio

On an existing checkout, stop the dev server, run `pnpm install --frozen-lockfile`, then `pnpm db:migrate` once per database and `pnpm dev`. Your original questions and profiles remain intact. Use the same host as `BETTER_AUTH_URL` throughout sign-in and play.

After signing in, choose **Explore Studio** or visit [the command deck](http://localhost:3000/studio). Try [Signal sum](http://localhost:3000/studio/code/p1) first. A low-motion control at the foot of each Studio page pauses animated scenery.

| Area                         | How it works                                                                                                                                                                       |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Code Arena                   | Search 52 original challenges and 506 two-step remixes. Choose a tier, write a function, run the examples or enter a custom array. Submit checks 15 cases including hidden inputs. |
| Campaign                     | Clear 25 linked challenges across five chapters. Each fifth challenge is the chapter boss. Arena solves also count here.                                                           |
| Daily Rift and weekly league | A shared coding challenge rotates at midnight UTC. Share a completion link after solving. The top 50 weekly coding XP totals reset each Monday at 00:00 UTC.                       |
| Learning paths               | 12 short lessons, 36 parameterised question templates, 3,240 numbered exercises and 100 mixed 10-question practice tests. Retry missed questions after a session.                  |
| Quiz Battle                  | Five shared rounds of 25 seconds each. Quick matches pair two players. Private rooms support 2–8 players and the host starts the quiz.                                             |
| 1v1 Sports                   | Each player takes five penalties or bats for six deliveries. Both players lock in one move before the result is revealed, or the clock expires.                                    |
| Labs and Arcade              | Query a temporary SQLite dataset, step through three sorts, try a stack or queue, or play any of 15 games without affecting ranked sprints.                                        |
| Interview and mentor         | Practise 20 scenarios with five follow-ups each. Save private notes and compare against checklists. Recommendations use completion counts.                                         |
| Community                    | Browse 12 discussions per page, sort by activity, newest or votes, edit your own posts, copy thread links and report content for moderation.                                       |

Studio tracks first solves, drill credit, ranks, milestones and streaks independently of classic sprint points. A day counts toward your streak when you earn XP. The practice timers run in the browser. The server checks multiplayer deadlines and scores. Quiz and sports standings stay in the room and award no sprint points or Studio XP.

JavaScript runs in a separate QuickJS context for every input with an 8 MiB guest heap and a 600 ms execution budget per batch. The elapsed time shown includes setup. Browser drafts are stored per user, problem and language on that device. Submitting saves source and results to the account. Avoid putting secrets in code or notes. SQL runs in a disposable browser worker with a six-second timeout and never queries Neon.

### Optional integrations

- Python, Java, C++, C, Go and TypeScript use a trusted Judge0 CE deployment over HTTPS. Configure `JUDGE0_URL` and `JUDGE0_KEY` on the server, check the configured language IDs in `src/lib/studio/judge.ts` and test each starter before public rollout. Source and test inputs are sent to that service when running or submitting those languages.
- For the AI tutor, create a key in [Google AI Studio](https://aistudio.google.com/apikey) under a dedicated Free Tier project with billing disabled. Add `GEMINI_API_KEY` to `.env.local`, restart the server and open `/studio/mentor`. Gemini 3.1 Flash-Lite has usage limits. Google may use free-tier prompts and responses to improve its products. Keep private code out of prompts. The app never switches to a paid provider. Billing depends on the key's project. Without a key, practice recommendations and hints still work.
- Use `pnpm exec playwright test studio.spec.ts` to verify the expansion against a disposable test database with two generated accounts.

## Classic Descent results

Open **Profile** from the launch screen, sprint menu or results. Change your display name, preferred level or sound settings. Resume an active sprint or open a previous result. The cabinet shows every special badge and how to earn it. Completing a sprint with 5–6 correct answers earns bronze, 7–8 earns silver and 9–10 earns gold.

Profile totals include points earned during unfinished attempts. The **Leaderboard** ranks completed sprint points at each level. Tied scores share a rank. Weekly results start Monday at 00:00 UTC and use the sprint finish time. Your own row stays visible even outside the first 50. Other players see your display name, completed count, points and rank.

| Screen        | Phone                                                                | Desktop                                                                |
| ------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Launch        | [390 × 844](tests/e2e/__screenshots__/release-launch-390x844.jpg)    | [1440 × 900](tests/e2e/__screenshots__/release-launch-1440x900.jpg)    |
| Sprint result | [390 × 844](tests/e2e/__screenshots__/arena-summary-390x844.jpg)     | [1440 × 900](tests/e2e/__screenshots__/arena-summary-1440x900.jpg)     |
| Profile       | [390 × 844](tests/e2e/__screenshots__/arena-profile-390x844.jpg)     | [1440 × 900](tests/e2e/__screenshots__/arena-profile-1440x900.jpg)     |
| Leaderboard   | [390 × 844](tests/e2e/__screenshots__/arena-leaderboard-390x844.jpg) | [1440 × 900](tests/e2e/__screenshots__/arena-leaderboard-1440x900.jpg) |

## Mini-games

Choose **Redeem your life** to spin the reel. Wait for the countdown or press Start. Win to keep your life and earn 5, 10 or 15 points according to level. Losing, forfeiting or leaving a run unresolved for 90 seconds costs one life. The 90 seconds begin when the server creates the run and include reading the explanation. The next server interaction settles an expired run. A same-tab refresh restores the board without resetting the deadline.

- **Binary Blitz** uses the bit buttons or number keys to match three targets.
- **Bug Smash** uses taps or the numbered shortcuts to catch JavaScript and Python syntax errors. Three misses or three wrong taps end the game.
- **Type Sprint** checks each character, including indentation and capitalization. Tap the snippet to reopen the keyboard.

The animated scanners pause during mini-games. If you prefer a still background, enable reduced motion in your device settings.

| Preview      | Phone                                                                | Desktop                                                                |
| ------------ | -------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Roulette     | [390 × 844](tests/e2e/__screenshots__/mini-roulette-390x844.jpg)     | [1440 × 900](tests/e2e/__screenshots__/mini-roulette-1440x900.jpg)     |
| Binary Blitz | [390 × 844](tests/e2e/__screenshots__/mini-binary-blitz-390x844.jpg) | [1440 × 900](tests/e2e/__screenshots__/mini-binary-blitz-1440x900.jpg) |
| Bug Smash    | [390 × 844](tests/e2e/__screenshots__/mini-bug-smash-390x844.jpg)    | [1440 × 900](tests/e2e/__screenshots__/mini-bug-smash-1440x900.jpg)    |
| Type Sprint  | [390 × 844](tests/e2e/__screenshots__/mini-type-sprint-390x844.jpg)  | [1440 × 900](tests/e2e/__screenshots__/mini-type-sprint-1440x900.jpg)  |
| Out of lives | [390 × 844](tests/e2e/__screenshots__/mini-collapsed-390x844.jpg)    | [1440 × 900](tests/e2e/__screenshots__/mini-collapsed-1440x900.jpg)    |

Run `pnpm test:e2e redemption.spec.ts` with a disposable test database. The forced outcome controls are available only in development on `/play?sz_test=1` while a mini-game is running.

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

## Production checklist

- [ ] Follow the [V2 deployment plan](docs/DEPLOYMENT.md). Verify the selected revision in a Vercel preview before release. Keep the preview and production Neon databases separate.
- [ ] Set the following variables for the production environment. Keep private values out of source control, client code and screenshots.

| Variable                                      | Production value                                       |
| --------------------------------------------- | ------------------------------------------------------ |
| `DATABASE_URL`                                | Pooled Neon production URL for the app                 |
| `BETTER_AUTH_SECRET`                          | Unique secret generated with `openssl rand -base64 32` |
| `BETTER_AUTH_URL`                             | Public HTTPS origin without a trailing slash           |
| `NEXT_PUBLIC_APP_URL`                         | The same HTTPS origin                                  |
| `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` | Separate production GitHub OAuth app                   |
| `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` | Google web client with the public origin registered    |
| `ADMIN_EMAILS`                                | Comma-separated verified administrator email addresses |

- [ ] Register the two callback paths above on the production origin. Configure the matching site origin in each provider.
- [ ] Set `DATABASE_URL` to the **direct production URL** in a temporary shell using your secret manager. Confirm the target, back up existing data, and run the migration from the release checkout. Close the temporary shell when finished.

```powershell
if (-not $env:DATABASE_URL) { throw "Set the direct production URL first" }
pnpm.cmd db:migrate
if ($LASTEXITCODE -ne 0) { throw "Migration failed" }
```

On macOS or Linux, use `DATABASE_URL="${PRODUCTION_DIRECT_URL:?Missing production URL}" pnpm db:migrate`. Only for a fresh database, run `pnpm db:seed` with the same direct connection after migration. Seeding updates existing question IDs and can overwrite edits.

- [ ] Deploy, then verify both sign-in providers, administrator access, a complete sprint, profile and leaderboard. Check the portal and typing game with the keyboard open on a physical phone. Confirm the HTTPS response headers. Keep current-affairs drafts unpublished until reviewed.

## Scripts

| Command                                               | Purpose                                          |
| ----------------------------------------------------- | ------------------------------------------------ |
| `pnpm dev`                                            | Start development on port 3000                   |
| `pnpm build`, `pnpm start`                            | Build and serve the production app               |
| `pnpm db:generate`, `pnpm db:migrate`, `pnpm db:seed` | Generate SQL, apply migrations or load seed data |
| `pnpm format`, `pnpm format:check`                    | Format files or check formatting                 |
| `pnpm lint`, `pnpm typecheck`                         | Check source and TypeScript types                |
| `pnpm test`, `pnpm test:e2e`                          | Run unit or browser tests                        |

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
