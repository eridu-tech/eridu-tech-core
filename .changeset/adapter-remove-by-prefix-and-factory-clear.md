---
"eridu-tech": minor
---

Add `removeByPrefix` to the lock, semaphore, shared-lock, rate-limiter and circuit-breaker adapter contracts, and `clear` to their factory contracts.

- `ILockAdapter`, `ISemaphoreAdapter`, `ISharedLockAdapter`, `IRateLimiterAdapter` and `ICircuitBreakerAdapter` now require `removeByPrefix(prefix: string): Promise<void>`. It removes every entry whose key starts with the literal `prefix`; an empty prefix removes every entry.
- `ILockFactory`, `ISemaphoreFactory`, `ISharedLockFactory`, `IRateLimiterFactory` and `ICircuitBreakerFactory` now require `clear(): Promise<void>`, which removes every entry managed by the factory's adapter.
- Memory, MongoDB, Redis, Kysely, no-op and wrapper adapters implement `removeByPrefix`. Redis adapters reuse `removeRedisKeysByPrefix` and respect `useShardingKey`.
- Factories, resolvers, proxy factories and the adapter error wrappers forward the new methods, and the prefix plugins apply their configured prefix to `removeByPrefix` calls.
- The shared adapter and factory test suites were updated to cover the new methods.
