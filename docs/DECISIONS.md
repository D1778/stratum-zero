# Stratum Zero decisions

## 22 December 2026 · Studio preview

Keep classic Descent rules and data separate. The five coding tiers and Studio XP are independent of the three sprint levels. A composite database key prevents duplicate first-solve credit. The weekly league ranks only coding XP. Battle row locks serialise answers and a transaction awards the winner once. Poll every 2.2 seconds while visible for this preview. Unclaimed rooms expire after ten minutes.

CodeMirror supplies an on-demand syntax editor. QuickJS runs JavaScript inside WebAssembly with separate contexts, time checks and memory bounds. SQL.js runs in a disposable browser worker. Other languages require a separately configured Judge0 service. The tutor is opt-in and recommendations work without an AI key. These choices keep the local setup independent of container services.

Before a large public launch, isolate judge traffic on dedicated workers, add distributed rate and budget controls, define data retention and moderation policies, and load-test concurrent battles. This preview uses per-instance throttles.

## 22 December 2026 · Ranking periods

The leaderboard sums completed sprint scores per level. Weekly scores use the finish timestamp with a Monday 00:00 UTC boundary so everyone plays in the same period. Equal scores share a rank. The first 50 rows are ordered by score and then a stable internal ID. A player outside the first 50 also sees their own result. Profile totals continue to include every point earned.

## 21 December 2026 · Hosted PostgreSQL for development

The development laptop has limited memory. Run Next.js locally and use Neon for PostgreSQL 16+.
This keeps the database server off the laptop. Database features require internet access.

- Phase 1 runs without database credentials or a local database service.
- From Phase 2, the app and Drizzle scripts use the Neon development connection in `.env.local`.
- Keep production data and credentials separate. Use a pooled connection for the deployed app and a direct connection for migrations.
