---
title: "Cache middlewares"
description: "To begin using the cache middlewares, you'll need to create and configure a CacheResolver instance:"
sidebar:
    label: "Middlewares"
    order: 5
tags:
    - "cache"
    - "middlewares"
    - "aop"
seo:
    keywords:
        - "Cache"
        - "Middlewares"
        - "AOP"
---

## Initial configuration

To begin using the cache middlewares, you'll need to create and configure a `CacheResolver` instance:

```ts file=./samples/cache.ts

```

## withCacheFactory middleware {#with_cache_factory_middleware}

The Cache middleware intercepts function calls and caches their return values using a configurable cache store. When the wrapped function is invoked, the middleware derives a cache key from the function's arguments. If the key exists in the cache, the cached value is returned immediately without executing the function. Otherwise, the wrapped function runs and its result is stored in the cache via `getOrPut`, so concurrent misses are serialized by the cache lock; the result is returned. The `key` setting returns the cache key (an `Invocable` receiving the wrapped function's arguments), and `ttl` optionally overrides the cache default (`null` means no expiration).

The factory accepts any resolver that can return a cache with `getOrPut`, so `CacheResolver`, `ProxyCacheResolver` and narrowed resolver shapes all work.

> [!NOTE]
>
> See the [`GetOrAddCacheResolver`](/api/cache/middlewares/type-aliases/getoraddcacheresolver/) API docs for the resolver type signature.

### Usage

```ts file=./samples/with-cache-factory.ts

```

Calling `withCache()` directly uses the resolver's default adapter (`memory`). Use `withCache.use("redis")` to run the wrapped function through a specific registered adapter.

> [!NOTE]
>
> Here is a complete list of settings for the [`withCache`](/api/cache/middlewares/type-aliases/withcachesettings/) function.

## withInvalidationFactory middleware {#with_invalidation_factory_middleware}

The Cache invalidation middleware intercepts function calls and invalidates a cache entry after the wrapped function has been invoked. The cache key is derived from the function's arguments via the `key` setting. After the wrapped function runs, the `shouldInvalidate` setting decides whether to invalidate based on the function's arguments and return value; when it returns `true` (the default), the cache entry is removed from the selected cache adapter with `removeMany`, so missing keys are ignored.

This is useful for write-invalidation caching patterns, where stale cached data must be cleared after a mutation.

The factory accepts any resolver that can return a cache with `removeMany`.

> [!NOTE]
>
> See the [`RemoveCacheResolver`](/api/cache/middlewares/type-aliases/removecacheresolver/) API docs for the resolver type signature.

### Usage

```ts file=./samples/with-invalidation.ts

```

Use `withInvalidation()` to invalidate through the resolver's default adapter (`memory` in this example), or `withInvalidation.use("redis")({ ... })` to select a specific adapter.

> [!NOTE]
>
> Here is a complete list of settings for the [`withInvalidation`](/api/cache/middlewares/type-aliases/withinvalidationsettings/) function.

## Further information

For further information refer to [`eridu-tech/cache`](/api/cache/core/) API docs.
