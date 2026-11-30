---
"eridu-tech": patch
---

Stop hiding MongoDB schema errors in the MongoDB adapters.

- `MongodbCacheAdapter`, `MongodbCircuitBreakerAdapter`, `MongodbEventBusAdapter`, `MongodbLockAdapter`, `MongodbRateLimiterAdapter`, `MongodbSemaphoreAdapter` and `MongodbSharedLockAdapter` no longer wrap `createIndex` in a `try/catch`. `createIndex` is already a no-op when the same index exists, so `init()` stays idempotent, while real failures (missing permissions, authentication errors, or an existing index with conflicting options such as a different `unique` or `expireAfterSeconds` setting) now reject the returned promise instead of being ignored.
- `deInit()` no longer wraps `dropIndexes()` and `drop()` in `try/catch`, and only drops the collection. Dropping a collection removes its indexes, and the MongoDB driver reports a missing collection as `false` instead of throwing, so `deInit()` still resolves when the collection was never created.
