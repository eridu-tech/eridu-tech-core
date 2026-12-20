---
"eridu-tech": minor
---

Rewrite the `cache` module with new contracts, derivables, adapters, middlewares, plugins and test utilities.

> **Breaking change.** The new module replaces the previous `eridu-tech/cache` API. Cache adapters and consumers must be updated before upgrading.

## Removed methods

- **`ICacheAdapter`**: `add`, `update`, `increment` and `getOrAdd` (replaced by `getOrPut`).
- **`IWritableCache` and the cache derivables**: `getOrAdd` (replaced by `getOrPut`), `add`, `addOrFail`, `update`, `updateOrFail`, `increment`, `incrementOrFail`, `decrement`, `decrementOrFail`, `remove` and `removeOrFail`.
- **`withCacheWriteLock` plugin** (`WithCacheWriteLockMethods`, `WithCacheWriteLockSettings` and its `eridu-tech/cache/plugins` export): removed entirely. `Cache.getOrPut` now serializes function-valued misses with `lockFactory`, `defaultLockTtl` and the per-call `lockTtl` option, while adapters use atomic `getOrPut` / `getAndRemove` operations.
- **Schema settings**: the `schema` and `shouldValidateOutput` settings on `CacheSettingsBase` (used by `Cache` and `CacheResolver`) are removed. Schema validation is now configured per key through `cacheToken(key, { schema })` and runs when reading values with that token; write-time validation is no longer performed.
- **Errors**: `KeyExistsCacheError` (only used by `addOrFail`) is removed.

## Changed methods

### Contracts

| Member                                     | Change                                                                                                                                                                                                                                                            |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ICacheAdapter.getOrPut`                   | Renamed from `getOrAdd` and now optional. Takes `(key, valueToAdd: TType, ttl: Date \| null)` with a plain value instead of an invocable loader, because `Cache` evaluates function defaults. Fallback when omitted: `get` + `put`.                               |
| `ICacheAdapter.getAndRemove`               | Now optional. Fallback when omitted: `get` + `removeMany`.                                                                                                                                                                                                        |
| `ICacheAdapter.put`                        | Returns `Promise<void>` instead of `Promise<boolean>`.                                                                                                                                                                                                            |
| `ICacheAdapter.removeMany`                 | Returns `Promise<void>` instead of `Promise<boolean>`.                                                                                                                                                                                                            |
| `IReadableCache.get`, `getOrFail`, `getOr` | Key type is `CacheTokenAware<TType>` instead of `string`; the value type is inferred from the token, and a token's schema validates read values.                                                                                                                  |
| `IWritableCache.getAndRemove`              | Key type is `CacheTokenAware<TType>` instead of `string`; the value type is inferred from the token, and a token's schema validates the returned value.                                                                                                           |
| `IReadableCache.getOr`                     | `defaultValue` is `AsyncLazyable<TType>` instead of `AsyncLazyable<NoneFunc<TType>>`.                                                                                                                                                                             |
| `IReadableCache.exists`, `missing`         | Accept `CacheTokenAware` instead of `string`.                                                                                                                                                                                                                     |
| `IWritableCache.getOrPut`                  | Replaces `getOrAdd(key, valueToAdd, ttl?)`. Signature is `getOrPut(key, defaultValue: AsyncLazyable<TType>, settings?: GetOrPutSettings)`, where `GetOrPutSettings` is `{ ttl?, lockTtl? }`. Function defaults run under a lock for the key; resolves to `TType`. |
| `IWritableCache.put`                       | Key type is `CacheTokenAware<TType>`; returns `Promise<void>` instead of `Promise<boolean>`.                                                                                                                                                                      |
| `IWritableCache.removeMany`                | Accepts `OneOrMore<CacheTokenAware<string>>` instead of `Array<string>` and returns `Promise<void>` instead of `Promise<boolean>`.                                                                                                                                |
| `ICacheResolver`                           | Now extends `ICache<TType>` (previously it only declared `use()`), so `CacheResolver` and `ProxyCacheResolver` expose every cache method directly, delegating to the default adapter.                                                                             |

### Derivables, adapters, middlewares and plugins

- **`Cache`**: constructor no longer accepts `schema` or `shouldValidateOutput`; it adds `defaultLockTtl` (default 30 seconds) and `lockFactory` (default no-op lock), and adapter failures are normalized into `UnableTo*CacheError`. `getOrAdd` is replaced by `getOrPut`; all methods follow the new signatures and validate token schemas on read.
- **`CacheResolver` / `ProxyCacheResolver`**: follow the new signatures and inherit the new lock settings; `CacheResolver` now also implements the cache methods directly (see `ICacheResolver`).
- **Adapters** (`memory`, `no-op`, `redis`, `kysely`, `mongodb`): dropped the removed methods and implement the optional `getOrPut` / `getAndRemove` natively where supported (Redis Lua `eridu_cache_*` commands, Kysely `INSERT ... ON CONFLICT ... DO UPDATE ... RETURNING` / `DELETE ... RETURNING`, MongoDB `findOneAndDelete`); `put` and `removeMany` resolve `void`.
- **`withCacheJitter`**: enhances `put` and `getOrPut` (previously `add`, `put` and `getOrAdd`).
- **`withCachePrefix`**: enhances `get`, `getAndRemove`, `getOrPut`, `put`, `removeByPrefix` and `removeMany` (previously also `add`, `update`, `increment` and `getOrAdd`).
- **`withCacheFactory`**: calls `getOrPut` instead of `getOrAdd`; `GetOrAddCacheResolver` selects `Pick<ICache, "getOrPut">`.
- **`withInvalidationFactory`**: invalidates with `removeMany` instead of `remove`; `RemoveCacheResolver` selects `Pick<ICache, "removeMany">`.
- **`cacheTestSuite` / `cacheAdapterTestSuite`**: updated for the new API; the adapter suite's `getOrAdd` suite became `getOrPut`, and the `getAndRemove` / `getOrPut` suites are gated by `includeGetAndRemove` / `includeGetOrPut` (default `false`).

### Errors

- Added `UnableToGetCacheError`, `UnableToPutCacheError`, `UnableToRemoveManyCacheError` and `UnableToRemoveByPrefixCacheError`; adapter failures are wrapped in these, while `ValidationError` is propagated unchanged.
- `KeyNotFoundCacheError` is unchanged.

## Typed keys and schemas with `cacheToken`

`cacheToken<TType>(key, settings?)` creates a `CacheToken<TType>` (`{ cacheKey, schema? }`) that carries the cached value type and an optional Standard Schema validator passed through `CacheTokenSettings<TType>`. Every key-accepting cache method takes `CacheTokenAware<TType> = string | CacheToken<TType>`. Tokens are resolved to their `key` before reaching adapters, locks and plugins, so those keep receiving plain strings; plain string keys remain supported.

- **Typing a key**: passing a token infers the value type on all cache methods and rejects mismatched values at compile time.
- **Using a schema**: pass a Standard Schema validator (Zod, Valibot, ArkType, ...) through the `schema` setting. Values read through `get`, `getAndRemove` and `getOrPut` (and therefore `getOrFail` and `getOr`) are validated; invalid values throw `ValidationError` unchanged rather than being wrapped in `UnableTo*CacheError`. Validation is synchronous (async validators are rejected), and `put` does not validate.

### Typing a key

```ts
import { Cache } from "eridu-tech/cache";
import { cacheToken } from "eridu-tech/cache/contracts";
import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";

type User = { id: string; name: string };

const USER_KEY = cacheToken<User>("user:1");

const cache = new Cache<unknown>({ adapter: new MemoryCacheAdapter() });

await cache.put(USER_KEY, { id: "1", name: "Ada" });
const user = await cache.get(USER_KEY); // User | null, inferred from USER_KEY
await cache.put(USER_KEY, "not a user"); // TypeScript error
```

### Using a schema

```ts
import { Cache } from "eridu-tech/cache";
import { cacheToken } from "eridu-tech/cache/contracts";
import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";
import { ValidationError } from "eridu-tech/utilities";
import { z } from "zod";

type User = { id: string; name: string };

const userSchema = z.object({ id: z.string(), name: z.string() });
const USER_KEY = cacheToken<User>("user:1", { schema: userSchema });

const cache = new Cache<unknown>({ adapter: new MemoryCacheAdapter() });

// Values are validated when read through USER_KEY.
await cache.put(USER_KEY, { id: "1", name: "Ada" });
const user = await cache.get(USER_KEY); // User | null

// An invalid cached value rejects with ValidationError.
await cache.put("user:2", { id: 2 });
await cache.get(cacheToken<User>("user:2", { schema: userSchema })); // throws ValidationError
```

## Added

- **Contracts** (`eridu-tech/cache/contracts`): `ICache`, `ICacheBase`, `IReadableCache`, `IWritableCache`, `ICacheAdapter`, `ICacheResolver`, `GetOrPutSettings`, `CacheToken`, `CacheTokenSettings`, `CacheTokenAware`, `cacheToken` and the cache errors (`UnableToGetCacheError`, `UnableToPutCacheError`, `UnableToRemoveManyCacheError`, `UnableToRemoveByPrefixCacheError`, `KeyNotFoundCacheError`).
- **Derivables** (`eridu-tech/cache`): `Cache`, `CacheResolver` and `ProxyCacheResolver`, with per-key schema validation, configurable default TTLs and lock settings.
- **Adapters**: `memory-cache-adapter`, `no-op-cache-adapter`, `redis-cache-adapter`, `kysely-cache-adapter` (SQLite/Postgres) and `mongodb-cache-adapter`.
    - `RedisCacheAdapter` uses Redis Lua scripts: the `eridu_cache_get`, `eridu_cache_put`, `eridu_cache_get_or_add` and `eridu_cache_get_and_remove` commands run through `defineCommand`, so reads, writes and expiry checks are atomic.
    - `KyselyCacheAdapter` performs each operation in a single atomic statement without transactions (`DELETE ... RETURNING` for `getAndRemove`, `INSERT ... ON CONFLICT ... DO UPDATE ... RETURNING` for `getOrPut`).
