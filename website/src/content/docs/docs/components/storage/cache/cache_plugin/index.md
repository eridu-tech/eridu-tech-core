---
title: "Cache Plugins"
description: "The Cache prefix plugin intercepts calls to a cache adapter and transparently prefixes all cache keys with a configurable string. This enables logical k..."
sidebar:
    label: "Plugins"
    order: 6
tags:
    - "cache"
    - "plugins"
seo:
    keywords:
        - "Cache"
        - "Plugins"
        - "withCachePrefix"
        - "withCacheJitter"
        - "cacheToken"
---

## withCachePrefix plugin

The Cache prefix plugin intercepts calls to a cache adapter and transparently prefixes all cache keys with a configurable string. This enables logical key namespacing without modifying the adapter implementation.

### Use cases

- **Multi-tenant systems** — Prefix keys with a tenant identifier to isolate cache data between tenants
- **Environment isolation** — Separate development, staging, and production cache data
- **Versioning** — Prefix keys with a schema version for cache invalidation across deployments
- **Module scoping** — Organize cache keys by feature or module to avoid collisions

### How it works

The `withCachePrefix` function returns a [`PluginFn`](/docs/components/foundation/middleware/) that uses `enhance` on the `get`, `getAndRemove`, `getOrPut`, `put`, `removeByPrefix` and `removeMany` adapter methods. When an enhanced method is invoked, the plugin intercepts the call, prepends the configured prefix to the key argument (for `removeMany`, to each key in the array; for `removeByPrefix`, to the prefix), and forwards the modified arguments to the original method.

Cache tokens are resolved to their plain key by `Cache` before reaching adapters, plugins and locks, so prefixing works the same for `cacheToken` keys and plain string keys.

### Usage

```ts file=./samples/with-cache-prefix.ts

```

### Before/after behavior

**Before** — Keys are stored as-is:

```ts file=./samples/unprefixed-lookup.ts

```

**After** — Keys are automatically prefixed:

```ts file=./samples/prefixed-lookup.ts

```

> [!CAUTION]
>
> Because `withPlugin` uses `enhance` under the hood, the same edge case applies: if one enhanced method internally calls another enhanced method via `this`, the middleware will apply **twice**. Be mindful of inter-method calls when applying plugins that enhance multiple methods on the same instance.

> [!NOTE]
>
> For more information about the `withPlugin` function and applying plugins to adapters, see the [Middleware plugin](/docs/components/foundation/middleware/#plugin) documentation.

### Multiple keys — `removeMany`

The `removeMany` method receives an array of keys. The plugin maps over the array, prefixing each entry:

```ts file=./samples/remove-many-prefix.ts

```

## withCacheJitter plugin

The Cache jitter plugin adds random jitter to TTL values on cache `put` and `getOrPut` operations. Applying jitter to TTLs helps prevent cache stampedes (thundering-herd problems) by staggering the expiration times of cache entries that were originally created with the same TTL.

### Use cases

- **Cache stampede prevention** — Stagger cache entry expiry times to avoid multiple concurrent cache refreshes
- **Load smoothing** — Distribute cache refresh load across time rather than having it spike at predictable intervals
- **Distributed systems** — Reduce synchronized expiration across many cache nodes or instances

### How it works

The `withCacheJitter` function returns a [`PluginFn`](/docs/components/foundation/middleware/) that calls `enhance` on the `put` and `getOrPut` methods of the adapter. When either method is invoked, the plugin intercepts the call, applies a random jitter factor to the TTL, and forwards the modified arguments to the original method. A `null` TTL is left unchanged.

The jitter is calculated as a random percentage of the original TTL. For example, with the default `defaultJitter` of `0.2` (20 %), a TTL of 60 seconds will be randomly adjusted to somewhere between 48 and 72 seconds. Set `defaultJitter` to `0` to disable jitter.

> [!NOTE]
>
> The plugin enhances the `put` and `getOrPut` methods of the [`ICacheAdapter`](/api/cache/contracts/type-aliases/icacheadapter/) and applies random jitter to their third argument (`ttl`). See the [`withCacheJitter`](/api/cache/plugins/functions/withcachejitter/) API docs for details.

### Usage

```ts file=./samples/with-cache-jitter.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`withCacheJitter`](/api/cache/plugins/type-aliases/withcachejittersettings/) function.

> [!CAUTION]
>
> Because `withPlugin` uses `enhance` under the hood, the same edge case applies: if one enhanced method internally calls another enhanced method via `this`, the middleware will apply **twice**. Be mindful of inter-method calls when applying plugins that enhance multiple methods on the same instance.

> [!NOTE]
>
> For more information about the `withPlugin` function and applying plugins to adapters, see the [Middleware plugin](/docs/components/foundation/middleware/#plugin) documentation.
