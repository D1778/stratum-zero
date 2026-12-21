# Changelog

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
