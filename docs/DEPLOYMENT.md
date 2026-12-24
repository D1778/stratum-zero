# Stratum Zero V2 deployment plan

Use the private `D1778/stratum-zero` repository. At review time `main` contained only the project brief and documentation. The application is on `v2-expansion`. Test that revision first, then merge it into `main` for production. No Docker is needed.

**First deployment matters.** Vercel uses Production settings on a new project's first deployment, even for a preview request. Use a separate staging project for the first test with test-only values in that project's Production scope. Deploy from a clean checkout of `v2-expansion` via the Vercel CLI, selecting that staging project. Reserve the live project for the reviewed `main` branch. If a Vercel project already has deployments, an ordinary branch preview with isolated Preview variables is sufficient.

## 1. Prepare two environments

| Setting  | Preview                                  | Production                    |
| -------- | ---------------------------------------- | ----------------------------- |
| Branch   | `v2-expansion`                           | `main` after review           |
| Database | Separate Neon test branch with test data | Dedicated production database |
| Origin   | Stable HTTPS preview hostname            | Final public HTTPS hostname   |
| Sign-in  | Test OAuth clients                       | Production OAuth clients      |

Use the Next.js preset at the repository root with Node.js 24, the pinned pnpm version and `pnpm build`. Use the Node.js runtime for database and judge routes. Place Vercel functions near Neon. If Neon is in Singapore, choose Singapore (`sin1`). Keep production traffic gated until the live setup is checked. On a new project review the initial production deployment before sharing its URL.

## 2. Configure credentials

Set each value in the corresponding Vercel environment. Keep secrets out of source control and chat. Redeploy after changing environment values.

- `DATABASE_URL` uses the environment’s pooled Neon connection string.
- `BETTER_AUTH_SECRET` is unique per environment. Generate it from 32 random bytes.
- `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` are both the exact HTTPS origin with no trailing slash.
- `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` belong to that environment. Keep localhost credentials separate.
- `ADMIN_EMAILS` contains only the intended administrators’ verified email addresses.
- Optional services are listed in the [README](../README.md#optional-integrations). JavaScript and SQL work without extra providers. Enable Judge0 separately for additional languages. For optional Gemini coaching, set `GEMINI_API_KEY` on the server using a dedicated Google AI Studio Free Tier project with billing disabled. Test with a public programming question. Keep previews and production keys separate.

Register the exact origin in Google and the matching homepage in GitHub. Append `/api/auth/callback/github` and `/api/auth/callback/google` to the corresponding site origin for the redirect URLs. Use a separate GitHub OAuth app for each callback. Check that Google allows the intended sign-in audience.

## 3. Prepare the database

Run against preview first. Before production, record a recovery point, confirm the Neon project, branch and database name, then repeat from the exact release revision. In a temporary PowerShell session set `DATABASE_URL` from a secret manager to the **direct** connection for that environment. The runtime keeps its pooled URL. Keep migration and seed commands out of the Vercel build.

```powershell
pnpm.cmd install --frozen-lockfile
if ($LASTEXITCODE -ne 0) { throw "Install failed" }
if (-not $env:DATABASE_URL) { throw "Set the direct database connection first" }
pnpm.cmd db:migrate
if ($LASTEXITCODE -ne 0) { throw "Stop and inspect the migration" }
```

Verify the migration log includes the initial schema, sprint snapshots and Studio (`0000` through `0002`). Only on a fresh database run `pnpm.cmd db:seed`. Seeding can overwrite question edits. Close the temporary shell. Verify the questions and badges, and keep unreviewed current-affairs questions in draft.

## 4. Test the preview

- Run the [verification commands](../README.md#verify) with a disposable test database. Never point automated tests at production.
- On the Vercel preview, check both OAuth providers, sign-out, protected routes and admin access with an administrator and a regular user.
- Complete a timed sprint, lose and recover a life, resume after refresh and verify the final score and leaderboard. Open Studio, run and submit JavaScript and try the SQL lab.
- On a phone and the target laptop, check the five-second intro, reduced motion, level changes, Code Arena typing and Type Sprint with the phone keyboard open. Measure the first request after inactivity separately from repeated requests.
- Check function logs for timeouts, database errors and retries. Compare response times for sign-in, Studio and the next-question endpoint. The current rate limiter is per server instance. Add shared rate limiting before opening expensive endpoints to broad public traffic.

## 5. Release and roll back

After staging sign-off, prepare the production database and merge the tested revision into `main`. For a first launch, import the private GitHub repository into the live Vercel project after the merge. For an existing project, check the production branch and environment settings before merging because the merge can trigger deployment. Confirm the build uses production variables. Verify the live origin, sign-in, saved progress and a single challenge before inviting players. Watch error rates, function duration and Neon connection counts during the first day.

If a release causes failures, pause the rollout and restore the last known good deployment in Vercel. For a first launch without a prior deployment, restrict access and redeploy the corrected build. An app rollback leaves database changes in place. Check schema compatibility and use a reviewed migration or Neon recovery plan if needed.

## References

[Vercel deployment environments](https://vercel.com/docs/deployments/environments) · [Function regions](https://vercel.com/docs/functions/configuring-functions/region) · [Neon pooling](https://neon.com/docs/connect/connection-pooling) · [Vercel rollback](https://vercel.com/docs/instant-rollback)
