# Stratum Zero V1 — Setup Guide

Follow these steps once before Prompt 0. Steps 5–6 can wait until just before Phase 2.

---

## 1. Install the tools

| Tool           | Version                | Check it works                                        |
| -------------- | ---------------------- | ----------------------------------------------------- |
| Node.js        | Current LTS (22 or 24) | `node -v`                                             |
| pnpm           | Latest                 | `corepack enable` then `pnpm -v` (or `npm i -g pnpm`) |
| Git            | Any recent             | `git --version`                                       |
| Docker Desktop | Latest                 | `docker -v` (runs the local Postgres)                 |
| VS Code        | Optional               | For reading and editing code yourself                 |
| Chrome or Edge | Any                    | For testing; also try a real phone later              |

**On Windows:**

- Docker Desktop needs WSL2 turned on.
- If the Codex CLI gives you trouble, run it inside WSL2 (Ubuntu) and keep the project folder inside the WSL file system (e.g. `~/projects/stratum-zero`). That's also faster.

---

## 2. Set up Codex with Astra

You need a ChatGPT plan that includes Codex.

**Desktop app**

1. Open the Codex / ChatGPT desktop app.
2. Open the project folder.
3. Pick the newest Astra model in the model picker.

**CLI**

```bash
npm install -g @openai/codex@latest
codex --version            # GPT-6.3 Astra with ChatGPT sign-in needs 0.177.1 or later
cd stratum-zero
codex                      # sign in with ChatGPT the first time
/model                     # choose the Astra model
```

**Which Astra version**

- Everything in these files works with any GPT-6 Astra version.
- Persistent mode is the only GPT-6.3-specific feature, and you only need it for the optional one-shot prompt. To turn it on in the desktop app, choose GPT-6.3 Astra and click the ∞ button next to the reasoning slider.

**Reasoning effort:** High for Prompt 0, Phase 3 and Phase 5; Medium for the other phases.

---

## 3. Create the project folder and repo

```bash
mkdir stratum-zero
cd stratum-zero
git init
mkdir docs
```

Copy the three files in:

- `AGENTS.md` → the project root
- `PROMPTS.md` and `SETUP.md` → the `docs/` folder

```bash
git add .
git commit -m "docs: project brief for Stratum Zero V1"
```

On GitHub, create an **empty** repo called `stratum-zero` (no README), then:

```bash
git remote add origin https://github.com/<your-username>/stratum-zero.git
git branch -M main
git push -u origin main
```

---

## 4. Local database

Phase 1 creates `docker-compose.yml`. After Phase 1:

```bash
docker compose up -d       # starts Postgres in the background
```

Copy `.env.example` to `.env.local`. The `DATABASE_URL` for local Docker will already be in `.env.example`.

**No Docker?** Create a free project at Neon (neon.tech) and paste its connection string into `DATABASE_URL` instead.

---

## 5. OAuth apps (needed before Phase 2)

### GitHub

GitHub → Settings → Developer settings → OAuth Apps → **New OAuth App**

| Field                      | Value                                            |
| -------------------------- | ------------------------------------------------ |
| Homepage URL               | `http://localhost:3000`                          |
| Authorization callback URL | `http://localhost:3000/api/auth/callback/github` |

Copy the **Client ID**, then generate a **Client secret** and copy that too.

### Google

1. Google Cloud Console → create a project.
2. **OAuth consent screen:** External, and add your own email as a test user.
3. **Credentials → Create OAuth client ID → Web application**, with:

| Field                        | Value                                            |
| ---------------------------- | ------------------------------------------------ |
| Authorized JavaScript origin | `http://localhost:3000`                          |
| Authorized redirect URI      | `http://localhost:3000/api/auth/callback/google` |

These callback paths are Better Auth's defaults. If Codex sets a different auth path in Phase 2, use the URLs it gives you.

**For production:** create a second GitHub OAuth app, and add your Vercel domain to the Google client, using the same paths on your live domain.

---

## 6. Environment variables (`.env.local`)

```dotenv
DATABASE_URL=
BETTER_AUTH_SECRET=          # random, 32+ characters (see below)
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
ADMIN_EMAILS=your-email@example.com
```

To generate the secret, run either of these:

```bash
openssl rand -base64 32
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

`.env.local` must never be committed. Codex adds it to `.gitignore` in Phase 1; check that it's there.

---

## 7. Everyday commands (once Phases 1–3 are done)

```bash
pnpm install
docker compose up -d
pnpm db:migrate
pnpm db:seed
pnpm dev                          # http://localhost:3000
pnpm test                         # unit tests
pnpm exec playwright install      # first time only
pnpm test:e2e                     # end-to-end tests + screenshots
```

After Phase 7, the README Codex writes is the up-to-date reference for these commands.

---

## 8. Working through the phases

1. Make a branch: `git checkout -b phase-2-auth`.
2. Paste that phase's prompt from `docs/PROMPTS.md` into Codex.
3. Read the plan it posts first, and correct it if something's wrong.
4. When it finishes:
   - run `pnpm dev` and click through the new feature yourself
   - look at the screenshots in `tests/e2e/__screenshots__/`
5. Ask for fixes using the templates at the bottom of `PROMPTS.md`.
6. Merge into `main` and push.

**Admin access:** sign up with the email you put in `ADMIN_EMAILS`, then open `/admin/questions`. Review the seed questions there, and verify the draft current-affairs questions before publishing them.

---

## 9. Deploying (after Phase 7)

1. **Neon:** create a project and copy the pooled connection string.
2. **Vercel:** import the GitHub repo (framework: Next.js) and add every env variable with production values (`BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` = your Vercel URL).
3. **Run migrations and the seed against Neon** from your laptop:
   ```bash
   # macOS / Linux / WSL
   DATABASE_URL="<neon-url>" pnpm db:migrate && DATABASE_URL="<neon-url>" pnpm db:seed
   # Windows PowerShell
   $env:DATABASE_URL="<neon-url>"; pnpm db:migrate; pnpm db:seed
   ```
4. Add the production callback URLs to your GitHub and Google OAuth apps.
5. Test on a real phone, especially the portal and the type-sprint game with the keyboard open.

---

## 10. Checklist

- [ ] Node, pnpm, Git and Docker installed
- [ ] Codex signed in, Astra selected
- [ ] Repo created with `AGENTS.md` in the root and `docs/PROMPTS.md` + `docs/SETUP.md`
- [ ] Prompt 0 run, and its questions answered
- [ ] GitHub and Google OAuth apps created (before Phase 2)
- [ ] `.env.local` filled in and git-ignored
- [ ] Admin email set
