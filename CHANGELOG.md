# Changelog

## The Trap · Switchback

- Replaced the console puzzle with three playable trap boards. Jump over hazards, climb ladders and find both keys. Unranked checkpoints stay in the current browser per player and board.

## The Trap

- Added a timed escape room in Studio with linked puzzles, an inspectable decoy, server saves and unranked retries.

## Portfolio removal

- Removed the editor, public developer pages and QR dependency. Existing portfolio records are retained privately.

## Unfinished sprints

- Resume free or confirm a fresh sprint. Only confirmed replacements deduct one leaderboard point per answered question from the original level. Historical runs are unchanged.

## Developer portfolios

- Build a private draft at /studio/portfolio, import public GitHub projects, and publish or withdraw a profile at /u/{handle}. Optional coding activity updates live.
- Added Midnight and Paper templates, PDF printing and local QR rendering with qrcode.react.

## Gemini tutor

- Switched live coaching to Gemini 3.1 Flash-Lite. When the quota runs out, the tutor points learners to hints without switching providers.

## Sound feedback

- Enabling sound starts audio immediately and plays a confirmation. Muting stops playback. Portal and result effects are easier to hear on laptop speakers.

## 2026-12-23 · Code Arena and performance

- The airlock reveals a coding arena with three illuminated platforms. Phones use a smaller WebP. Internal page loads use a slim progress bar.
- Reduced the number of background elements and stopped continuous background motion during editing and gameplay.
- Split Studio tools and language modes, deferred the JavaScript runtime and syntax highlighter, and reduced database work for player visits and question selection.

## 2026-12-23 · Timed intro

- The home airlock now runs for five seconds with a loading bar and countdown. It opens the level picker automatically, with no skip control or shortcuts.
- Reduced motion and Studio’s low-motion preference still bypass the intro. Navigation within the app has no added delay.

## 2026-12-23 · Alpine descent

- Replaced the cartoon intro with a mechanical iris opening onto an alpine expedition. Rings unlock in opposite directions before the viewpoint passes through the airlock.
- Kept tap and keyboard skip, automatic dismissal and a static loading state for reduced motion.

## 2026-12-23 · Game loading screen

- Added a skippable home intro with an original robot crew, swirling portal rings and an animated charge bar.
- Reused the scene while routes load. Reduced motion and Studio’s low-motion preference skip the intro and stop the moving artwork.

## 2.0.0-alpha.1 · 2026-12-22 · Studio preview

- Added a signed-in Studio hub, five coding tiers, a guided campaign and a daily challenge.
- Added an editor, a JavaScript judge, private submission history, custom input, bookmarks, hints and an optional Judge0 adapter.
- Added practice tracks, mock tests, arcade games, a browser SQL lab, algorithm visualisations, interview notes and an optional tutor.
- Added private and matched duels, XP, ranks, milestones, weekly standings, streaks and community moderation.
- Added four PostgreSQL tables in migration 0002. Existing Descent scores and rules are unchanged.

## 1.0.0 · 2026-12-22 · Phase 7

- Added profile settings, lifetime totals, medals, special badges, paginated sprint history and resume links.
- Added weekly and all-time leaderboards with level filters, shared ranks and a personal row outside the top 50.
- Connected launch, sprint menu and results. Excluded unanswered questions from abandoned sprint accuracy.
- Added recovery and loading screens, social preview artwork, response headers, deployment instructions and browser coverage from redemption through ranking.

## 2026-12-22 · Phase 6

- Replaced the automatic life loss with roulette, Binary Blitz, Bug Smash and Type Sprint.
- Added weighted difficulty, resumable seeded games, expiry and single-use scoring inside the sprint transaction.
- Upgraded the mechanical backdrop with tracking lenses, scanner arcs, animated rails and a perspective grid. Motion pauses during active mini-games.

## 2026-12-22 · Phase 5

- Added a launch screen with a level switcher, timings, badge targets, typing animation and magnetic Begin Descent button.
- Added a transparent Canvas portal with adaptive particle budgets, a synchronized circular Arena reveal and synthesized sound. Sound preferences are saved per player.
- Added skippable category cards before each new question and a reduced-motion path. The visible clock waits for the reveal and respects the original server deadline.

## 2026-12-22 · Phase 4

- Added a ten-question Arena with server-controlled scoring, lives, hints, resume and badges.
- Added per-item snapshots and abandoned sprint tracking. Mini-game losses are automatic until Phase 6.
- Added a low-motion mechanical backdrop with moving shutters and circuit pulses. Reduced-motion mode keeps the scene still.

## 2026-12-21 · Phase 3

- Added typed question validation, weighted selection, saved option ordering and answer checks.
- Seeded 180 questions across three levels, including nine owner-review drafts, and six badges.
- Built the verified-admin question bank with search, filters, player previews, editing, status changes and JSON comparisons before import.
- Replaced the stacked logo with a faceted hexagonal zero and a cut-out Z in the header and favicon.

## 2026-12-21 · Phase 2

- Added all eleven authentication and game tables with Drizzle migrations on Neon PostgreSQL.
- Added email and password registration, sign-in, sign-out and optional GitHub and Google OAuth.
- Created profiles automatically, applied the chosen difficulty at sign-in and remembered changes across sessions.
- Protected private pages and API routes. Admin access requires a verified email listed in the server configuration.
- Added responsive authentication screens, a signed-in level preview, inline errors and browser checks.

## 2026-12-21 · Phase 1

- Set up the Next.js App Router, strict TypeScript, Tailwind CSS, ESLint, Prettier, Vitest and Playwright.
- Added the design tokens, locally served variable fonts and reusable Button, Card, Chip, LifeHexagon and Toast components.
- Built the responsive difficulty picker with original artwork, keyboard navigation, reduced motion and a How to play dialog.
- Added server-side level validation, a seven-day `sz_level` cookie and a sign-up preview that shows the saved difficulty.
- Added browser screenshots and tests for layout, navigation, persistence and invalid selections.
- Reserved the database commands for later phases. Phase 1 runs without credentials or a database service.
