# Stratum Zero

A coding and technology quiz built with Next.js, TypeScript and Tailwind CSS.

![Stratum Zero difficulty picker](tests/e2e/__screenshots__/landing-1440x900.jpg)

## Try Phase 1

Use Node.js 24 and pnpm 11. From the repository root, run

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Choose **Surface**, **Core** or **Abyss** to
see the selected difficulty on the sign-up preview. Use **Back to levels** to change it.
The browser remembers the selection for seven days.

This phase runs without a database, an environment file or any API keys. Account creation
and Neon integration follow in Phase 2. See [the setup guide](docs/SETUP.md) for later phases.
Keep secrets in `.env.local` and use only blank values or local URLs in `.env.example`.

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

Playwright starts a separate server on port 3100. It checks keyboard, pointer and touch input,
saved selections, reduced motion and layouts from 320 to 2560 pixels wide.
Review the [browser screenshots](tests/e2e/__screenshots__/) after a run.

To test the production build, set `PLAYWRIGHT_PRODUCTION=1` after running `pnpm build`.
If Chromium is already installed, `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` can point to its executable.
