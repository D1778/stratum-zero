# Stratum Zero V1 decisions

## 21 December 2026 · Hosted PostgreSQL for development

The development laptop has limited memory. Run Next.js locally and use Neon for PostgreSQL 16+.
This keeps the database server off the laptop. Database features require internet access.

- Phase 1 runs without database credentials or a local database service.
- From Phase 2, the app and Drizzle scripts use the Neon development connection in `.env.local`.
- Keep production data and credentials separate. Use a pooled connection for the deployed app and a direct connection for migrations.
