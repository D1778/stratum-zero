# Stratum Zero V1 decisions

## 22 December 2026 · Ranking periods

The leaderboard sums completed sprint scores per level. Weekly scores use the finish timestamp with a Monday 00:00 UTC boundary so everyone plays in the same period. Equal scores share a rank. The first 50 rows are ordered by score and then a stable internal ID. A player outside the first 50 also sees their own result. Profile totals continue to include every point earned.

## 21 December 2026 · Hosted PostgreSQL for development

The development laptop has limited memory. Run Next.js locally and use Neon for PostgreSQL 16+.
This keeps the database server off the laptop. Database features require internet access.

- Phase 1 runs without database credentials or a local database service.
- From Phase 2, the app and Drizzle scripts use the Neon development connection in `.env.local`.
- Keep production data and credentials separate. Use a pooled connection for the deployed app and a direct connection for migrations.
