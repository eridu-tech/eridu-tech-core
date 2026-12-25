---
title: "Cache usage"
description: "The eridu-tech/cache component provides a way for storing key-value pairs with expiration independent of data storage"
sidebar:
    label: "Usage"
    order: 1
tags:
    - "cache"
    - "usage"
    - "schema"
    - "validation"
seo:
    keywords:
        - "Cache"
        - "Usage"
        - "Schema"
        - "Validation"
---

The `eridu-tech/cache` component provides a way for storing key-value pairs with expiration independent of data storage

## Initial configuration

To begin using the `Cache` class, you'll need to create and configure an instance:

```ts file=./samples/cache-initial-config.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`Cache`](/api/cache/core/type-aliases/cachesettingsbase/) class.

## Cache basics

### Storing keys

Use `put` to store a value under a key, optionally with a TTL that overrides the default. An existing entry is replaced and nothing is returned:

```ts file=./samples/cache-put.ts

```

### Retrieving keys

You can retrieve the key:

```ts file=./samples/cache-get.ts

```

### Getting or storing a value

`getOrPut` returns the cached value, or stores and returns the default when the key is missing. The default can be a value or a sync/async function; function defaults run under a lock for the key, so concurrent callers compute and store the value only once. Plain value defaults use the adapter's atomic `getOrPut` operation. Use `ttl` and `lockTtl` through `GetOrPutSettings` to control expiration for this call.

> [!NOTE]
>
> See the [`GetOrPutSettings`](/api/cache/contracts/type-aliases/getorputsettings/) API docs for the settings type signature, fields, and defaults.

```ts file=./samples/cache-get-or-put.ts

```

Locks are configured through the `defaultLockTtl` and `lockFactory` settings. Pass a `LockFactory` with a shared lock adapter, such as Redis, to serialize `getOrPut` misses across processes:

```ts file=./samples/cache-lock-config.ts

```

If the lock cannot be acquired for a function-valued miss, `getOrPut` rejects with `FailedAcquireLockError` or `UnableToAcquireLockError`.

### Checking key existence

You can check if the key exists (plain string keys and `cacheToken` values are both accepted):

```ts file=./samples/cache-exists.ts

```

You can check if the key is missing:

```ts file=./samples/cache-missing.ts

```

### Removing keys

Use `getAndRemove` to read a value and remove it in one call. It returns the value, or `null` when the key is missing or expired:

```ts file=./samples/cache-get-and-remove.ts

```

Use `removeMany` to remove one key or an iterable of keys. Missing keys are ignored, and nothing is returned:

```ts file=./samples/cache-remove-many.ts

```

Use `clear` to remove every entry:

```ts file=./samples/cache-clear.ts

```

## Patterns

### Typed keys with `cacheToken`

Cache keys can be plain strings or `CacheToken` values created with `cacheToken` from `eridu-tech/cache/contracts`. A token carries the cached value type and an optional Standard Schema validator. Passing a token infers the value type on every cache method and rejects mismatched values at compile time:

> [!NOTE]
>
> See the [`cacheToken`](/api/cache/contracts/functions/cachetoken/), [`CacheToken`](/api/cache/contracts/type-aliases/cachetoken/), [`CacheTokenSettings`](/api/cache/contracts/type-aliases/cachetokensettings/), and [`CacheTokenAware`](/api/cache/contracts/type-aliases/cachetokenaware/) API docs for their type signatures.

```ts file=./samples/compile-time-type-safety.ts hide-suppressions

```

Tokens are resolved to their plain key before reaching adapters, locks and plugins, so those always receive strings. Plain string keys remain supported.

If you have multiple types you can use algeberical enums:

```ts file=./samples/cache-union-types.ts

```

Alternatively you can use different `Cache` classes with different namespaces:

```ts file=./samples/cache-multiple-namespaces.ts

```

### Runtime type safety

Pass a Standard Schema validator through the `schema` setting of `cacheToken` to validate values for that key. This works with any library that implements the `StandardSchemaV1` specification, such as Zod, ArkType and Valibot.

A token schema is applied when values are read through that token:

- `get`, `getAndRemove` and `getOrPut` validate the returned value; `getOrFail` and `getOr` delegate to `get`, so they validate too.
- `put` does not perform write-time validation; the value is stored as given.
- Validation is synchronous, so async validators are rejected.
- Invalid values throw a `ValidationError` (from `eridu-tech/utilities`) unchanged — the error is not wrapped in `UnableTo*CacheError`.

```ts file=./samples/cache-runtime-validation.ts hide-suppressions

```

#### Reading without schema validation

Schema validation is configured per key. Reading the same entry with a plain string key, or with a token that has no `schema`, skips validation:

```ts file=./samples/cache-skip-schema-validation.ts

```

### Additional methods

You can retrieve the key and if it does not exist a `KeyNotFoundCacheError` will be thrown:

```ts file=./samples/cache-get-or-fail.ts

```

You can retrieve the key and if it does not exist return a default value. The default can be a value or a sync/async function (`AsyncLazyable`):

```ts file=./samples/cache-get-or.ts

```

### Errors

`Cache` normalizes unexpected adapter failures into `UnableTo*CacheError` errors while preserving the original error in `cause`; `ValidationError` is propagated unchanged.

- `KeyNotFoundCacheError` — `getOrFail` when the key is missing or expired.
- `UnableToGetCacheError` — `get`, `getAndRemove` or `getOrPut` fails to read.
- `UnableToPutCacheError` — `put` fails.
- `UnableToRemoveManyCacheError` — `removeMany` fails.
- `UnableToRemoveByPrefixCacheError` — `clear` fails.
- `FailedAcquireLockError` / `UnableToAcquireLockError` — the lock around a function-valued `getOrPut` miss cannot be acquired.

The cache errors are exported from `eridu-tech/cache/contracts`, together with `CACHE_ERRORS`, `AllCacheErrors` and `isCacheError`.

### Separating cache reading from manipulation

The library includes these contracts:

- [`IReadableCache`](/api/cache/contracts/type-aliases/ireadablecache/) - Allows only for reading cache.

- [`IWritableCache`](/api/cache/contracts/type-aliases/iwritablecache/) - Allows only for writing and removing cache entries.

- [`ICache`](/api/cache/contracts/type-aliases/icache/) - Combines `IReadableCache` and `IWritableCache`.

This separation makes it easy to visually distinguish the contracts, making it immediately obvious that they serve different purposes.

```ts file=./samples/cache-read-write-contracts.ts

```

## Further information

For further information refer to [`eridu-tech/cache`](/api/cache/core/) API docs.
