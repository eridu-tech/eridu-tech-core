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
        - "withCacheSchema"
---

## withCachePrefix plugin

The Cache prefix plugin intercepts calls to a cache adapter and transparently prefixes all cache keys with a configurable string. This enables logical key namespacing without modifying the adapter implementation.

### Use cases

- **Multi-tenant systems** — Prefix keys with a tenant identifier to isolate cache data between tenants
- **Environment isolation** — Separate development, staging, and production cache data
- **Versioning** — Prefix keys with a schema version for cache invalidation across deployments
- **Module scoping** — Organize cache keys by feature or module to avoid collisions

### How it works

The `withCachePrefix` function returns a [`PluginFn`](/docs/components/foundation/middleware/) that calls `enhance` on each adapter method that accepts a cache key. When an enhanced method is invoked, the plugin intercepts the call, prepends the configured prefix to the key argument, and forwards the modified arguments to the original method.

The plugin prefixes keys for the following methods:

| Method           | Key argument             | Pattern                     |
| ---------------- | ------------------------ | --------------------------- |
| `get`            | Second argument (`key`)  | `prefix + key`              |
| `getAndRemove`   | Second argument (`key`)  | `prefix + key`              |
| `getOrPut`       | Second argument (`key`)  | `prefix + key`              |
| `put`            | Second argument (`key`)  | `prefix + key`              |
| `removeMany`     | Second argument (`keys`) | `keys.map(k => prefix + k)` |
| `removeByPrefix` | Second argument (`key`)  | `prefix + key`              |

Methods that do not accept a key (`removeAll`) are unaffected.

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

The `withCacheJitter` function returns a [`PluginFn`](/docs/components/foundation/middleware/) that calls `enhance` on the `put` and `getOrPut` methods of the adapter. When either method is invoked, the plugin intercepts the call, applies a random jitter factor to the TTL, and forwards the modified arguments to the original method.

The jitter is calculated as a random percentage of the original TTL. For example, with the default `defaultJitter` of `0.2` (20 %), a TTL of 60 seconds will be randomly adjusted to somewhere between 48 and 72 seconds.

| Method     | TTL argument   | Behaviour                        |
| ---------- | -------------- | -------------------------------- |
| `put`      | Third argument | Applies random jitter to the TTL |
| `getOrPut` | Third argument | Applies random jitter to the TTL |

### Usage

```ts file=./samples/with-cache-jitter.ts

```

### Settings

| Option          | Type     | Default | Description                                                                |
| --------------- | -------- | ------- | -------------------------------------------------------------------------- |
| `defaultJitter` | `number` | `0.2`   | The jitter factor as a ratio of the original TTL (e.g., `0.2` means ±20 %) |

> [!CAUTION]
>
> Because `withPlugin` uses `enhance` under the hood, the same edge case applies: if one enhanced method internally calls another enhanced method via `this`, the middleware will apply **twice**. Be mindful of inter-method calls when applying plugins that enhance multiple methods on the same instance.

> [!NOTE]
>
> For more information about the `withPlugin` function and applying plugins to adapters, see the [Middleware plugin](/docs/components/foundation/middleware/#plugin) documentation.
