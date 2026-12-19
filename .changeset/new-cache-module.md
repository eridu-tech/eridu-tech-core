---
"eridu-tech": minor
---

Add the new `cache` module with a rewritten contract, derivables, adapters, middlewares, plugins and test utilities.

> **Breaking change.** The new module replaces the previous `eridu-tech/cache` surface. Existing cache adapters and consumers must be updated before upgrading.

## Removed methods

- **`ICacheAdapter`:**
    - `add(key, value, ttl)`
    - `update(key, value)`
    - `increment(key, value)`
    - `getOrAdd(key, valueToAdd, ttl)` (replaced by `getOrPut`, see below)
- **`IWritableCache` and the `Cache` derivable:**
    - `getOrAdd(key, valueToAdd, ttl)` (replaced by `getOrPut`, see below)
    - `add(key, value, ttl)`
    - `addOrFail(key, value, ttl)`
    - `update(key, value)`
    - `updateOrFail(key, value)`
    - `increment(key, value)`
    - `incrementOrFail(key, value)`
    - `decrement(key, value)`
    - `decrementOrFail(key, value)`
    - `remove(key)`
    - `removeOrFail(key)`
- **`withCacheWriteLock` plugin** — removed entirely; the plugin, its file and its `eridu-tech/cache/plugins` export no longer exist. Write serialization is now handled by the `lockFactory` / `defaultLockTtl` settings and the per-call `lockTtl` option on `Cache.getOrPut`, which locks function-valued misses, and by the adapters' atomic `getAndRemove` / `getOrPut` operations.
- **Other plugins:**
    - `withCacheJitter` no longer enhances `add`.
    - `withCachePrefix` no longer enhances `add`, `update` or `increment`.
- **Errors:** `KeyExistsCacheError` (only used by the removed `addOrFail`).

## Changed methods

- **`ICacheAdapter.getAndRemove`** — was required, now optional (`getAndRemove?`). Adapters without a native atomic read-and-delete fall back to `get` + `removeMany`.
- **`ICacheAdapter.getOrPut`** (previously `getOrAdd`) — renamed and made optional. The second argument is now a plain `TType` instead of an `InvocableFn`, because the loader is evaluated by `Cache.getOrPut`, not by the adapter.
- **`ICacheAdapter.put`** — returns `Promise<void>` instead of `Promise<boolean>`.
- **`ICacheAdapter.removeMany`** — returns `Promise<void>` instead of `Promise<boolean>`.
- **`IWritableCache.getOrPut`** — replaces `getOrAdd(key, valueToAdd, ttl?)`. It takes `(key, defaultValue, settings?: GetOrPutSettings)`, where `GetOrPutSettings` is `{ ttl?, lockTtl? }`, and resolves to the cached value.
- **`IWritableCache.put`** — returns `Promise<void>` instead of `Promise<boolean>`.
- **`IWritableCache.removeMany`** — accepts `OneOrMore<string>` (a key or an iterable of keys) and returns `Promise<void>`; previously it took `Array<string>` and returned `Promise<boolean>`.
- **`IReadableCache.getOr`** — `defaultValue` is now `AsyncLazyable<TType>` instead of `AsyncLazyable<NoneFunc<TType>>`.
- **`Cache`:** no longer accepts a schema in the constructor; call `withSchema(schema, settings?)` to get a schema-validated cache view. `getOrAdd` → `getOrPut` (same `GetOrPutSettings` and plain-value return); `put` and `removeMany` follow the new `ICache` signatures above.
- **Adapters** (`memory`, `no-op`, `redis`, `kysely`, `mongodb`): the `add`, `update`, `increment` and `getOrAdd` methods are gone; `getOrPut` and `getAndRemove` are implemented (natively where the backend supports it, e.g. `GETDEL`, `SET ... NX`, `DELETE ... RETURNING`, `findOneAndDelete`); `put` and `removeMany` resolve `void`.
- **`withCacheJitter`** — enhances `put` and `getOrPut` (previously `add`, `put` and `getOrAdd`).
- **`withCachePrefix`** — enhances `get`, `getAndRemove`, `getOrPut`, `put`, `removeByPrefix` and `removeMany` (previously also `add`, `update`, `increment` and `getOrAdd`).
- **`withCacheFactory`** — calls `getOrPut` instead of `getOrAdd`, and its minimal resolver type selects `Pick<ICache, "getOrPut">`.
- **`cacheAdapterTestSuite`** — the `getOrAdd` suite became a `getOrPut` suite, and both the `getAndRemove` and `getOrPut` suites are now conditional through the new `includeGetAndRemove` / `includeGetOrPut` settings (default `false`).
- **`ICache`:** now includes schema validation via `ICacheSchema.withSchema(schema, settings?)`. The previous `schema` method was renamed to `withSchema` on `Cache`, `CacheResolver`, `ProxyCache` and `ProxyCacheResolver`.
- **Schema validation errors** — `ValidationError` from `withSchema` is propagated unchanged instead of being wrapped in `UnableToGetCacheError` or `UnableToPutCacheError`.
- **Errors** — `UnableToGetCacheError`, `UnableToPutCacheError`, `UnableToRemoveManyCacheError` and `UnableToRemoveByPrefixCacheError` were added; `KeyNotFoundCacheError` is unchanged.

## Typed cache keys

`CacheToken<TType>` lets a cache key carry the type of the value stored under it. Create one with `cacheToken<TType>(key)`. At runtime it is still a plain string, so adapters, locks, plugins and existing string-based calls keep working, while the token lets TypeScript infer the cached value type from the key.

- `IReadableCache`, `IWritableCache`, `Cache`, `CacheResolver` and `ProxyCacheResolver` accept `CacheToken<TType>` for key parameters. Plain strings remain assignable.
- Passing a token to `put`, `get`, `getOrFail`, `getOr`, `getOrPut` or `getAndRemove` infers the value type from the token, so mismatched values are rejected by the compiler.

```ts
import { Cache } from "eridu-tech/cache";
import { cacheToken } from "eridu-tech/cache/contracts";
import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";

type User = { id: string; name: string };

const USER_KEY = cacheToken<User>("user:1");

const cache = new Cache<unknown>({
    adapter: new MemoryCacheAdapter(),
});

await cache.put(USER_KEY, { id: "1", name: "Ada" });

// User is inferred from the token; no type argument is needed.
const user = await cache.get(USER_KEY); // User | null
```

## Added

- **Contracts** (`eridu-tech/cache/contracts`): `ICache`, `ICacheBase`, `ICacheSchema`, `CacheSchemaSettings`, `IReadableCache`, `IWritableCache`, `ICacheAdapter`, `ICacheResolver`, `GetOrPutSettings`, `CacheToken`, `cacheToken` and the cache errors.
- **Derivables** (`eridu-tech/cache`): `Cache`, `CacheResolver` and `ProxyCacheResolver`, with optional schema validation, configurable default TTLs and a configurable lock factory.
- **Adapters:** `memory-cache-adapter`, `no-op-cache-adapter`, `redis-cache-adapter`, `kysely-cache-adapter` (SQLite/Postgres) and `mongodb-cache-adapter`.
    - `RedisCacheAdapter` is implemented using Redis Lua scripts. The `eridu_cache_get`, `eridu_cache_put`, `eridu_cache_get_and_remove` and `eridu_cache_get_or_add` commands run the cache logic inside Redis through `defineCommand`, so reads, writes and expiry checks are atomic and hash-tag sharded keys stay in the same slot.
    - `KyselyCacheAdapter` does not use transactions at all. Every operation is a single atomic database statement (`DELETE ... RETURNING` for `getAndRemove`, and `INSERT ... ON CONFLICT ... DO UPDATE ... RETURNING` for `getOrPut`), so it stays consistent without wrapping calls in a transaction.
