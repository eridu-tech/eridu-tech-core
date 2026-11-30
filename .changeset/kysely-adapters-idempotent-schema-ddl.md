---
"eridu-tech": patch
---

Fix the schema setup and teardown of the Kysely adapters.

- `KyselyCacheAdapter`, `KyselyCircuitBreakerAdapter`, `KyselyLockAdapter`, `KyselyRateLimiterAdapter`, `KyselySemaphoreAdapter` and `KyselySharedLockAdapter` now create and drop their table and index with `IF NOT EXISTS` / `IF EXISTS` instead of wrapping the schema call in a `try/catch`. Repeated `init()` and `deInit()` calls are still no-ops, but real failures (insufficient permissions, unreachable database, invalid column types) are no longer silently ignored and now reject the returned promise.
- Fixed the invalid `drop index ... on "<table>"` statement that `deInit()` emitted on `sqlite` and `postgres`. The `ON` clause is MySQL-only syntax, so dropping an index always failed and the error was swallowed by the previous `try/catch`.
- Known limitation: MySQL supports neither `CREATE INDEX IF NOT EXISTS` nor `DROP INDEX IF EXISTS`, so `KyselyCacheAdapter.init()` and `deInit()` no longer work on MySQL.
