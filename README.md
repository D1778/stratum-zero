# Stratum Zero

A coding and technology quiz built with Next.js, TypeScript, Better Auth and Neon PostgreSQL.

![Choose your difficulty](tests/e2e/__screenshots__/landing-1440x900.jpg)

## Run Phase 2

Use Node.js 24 and pnpm 11. From the project root, run `pnpm install --frozen-lockfile`.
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
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Choose a level and register or sign in.
The level is saved to your profile when you authenticate. From the play preview, you can change level or sign out.
Questions, admin editing and the playable sprint come in later phases.

## Database

The Drizzle migrations in `drizzle/` are versioned. Use `pnpm db:generate` after schema edits, review the SQL, then run `pnpm db:migrate`. The migration runner respects explicitly supplied environment variables. Keep development and production databases separate. Use a direct URL for migrations and a pooled URL for the deployed app. The schema is ready for the Phase 3 seed data.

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
