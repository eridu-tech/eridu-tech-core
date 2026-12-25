---
title: "DI Integration"
description: "The ProxyCacheResolver class creates an ICacheResolver whose underlying resolver is resolved from a DI container through its get callback."
sidebar:
    label: "DI integration"
    order: 7
tags:
    - "cache"
    - "di"
    - "dependency-injection"
seo:
    title: "Cache DI Integration"
    keywords:
        - "Cache"
        - "DI"
        - "Dependency injection"
---

The `ProxyCacheResolver` class creates an [`ICacheResolver`](/docs/components/storage/cache/cache_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback.

The returned proxy implements both `ICacheResolver` and `ICache`. `use` selects an adapter on the resolved `CacheResolver`, and the `ICache` methods such as `get`, `put` and `getOrPut` delegate to the resolver's default adapter.

The `get` setting is a container-agnostic, plain function called on every operation. `ProxyCacheResolver` is exported from `eridu-tech/cache`.

> [!NOTE]
>
> See the [`ICacheResolver`](/api/cache/contracts/type-aliases/icacheresolver/), [`ICache`](/api/cache/contracts/type-aliases/icache/), and [`ProxyCacheResolverSettings`](/api/cache/core/type-aliases/proxycacheresolversettings/) API docs for their signatures and the [`ProxyResolverSettings`](/api/utilities/contracts/type-aliases/proxyresolversettings/) type it builds on.

The proxy is wired to the container during `container.init()`. Create it **before** calling `init()`; calling `use()` or a cache method before the container is initialized throws an error.

## Initial configuration

Set up the memory and Redis cache adapters, create the container, then register the `CacheResolver` and wrap it with `ProxyCacheResolver`:

#### 1. Set up the memory cache adapter

```ts file=./samples/memory-cache-adapter.ts

```

#### 2. Set up the Redis cache adapter

```ts file=./samples/redis-cache-adapter.ts

```

#### 3. Create the dependency injection container

```ts file=./samples/container.ts

```

#### 4. Register and initialize the cache resolver

```ts file=./samples/cache-resolver-di-factory.ts

```

## Provider functions

Every cache implementation has a provider function exported from its module entrypoint, so no dedicated provider subpath is needed:

| Provider function       | Entrypoint                               | Registered token | Notes                                                                                                                                                                                    |
| ----------------------- | ---------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cacheResolverProvider` | `eridu-tech/cache`                       | `cacheResolver`  | Registers a `CacheResolver`; resolved adapter tokens from `adapters` plus `defaultAdapter`, lock settings and `enhance` are accepted. Initializes the resolver after `container.init()`. |
| `memoryCacheProvider`   | `eridu-tech/cache/memory-cache-adapter`  | `memoryCache`    | Accepts `map` and `enhance`; clears the map on container de-init.                                                                                                                        |
| `noOpCacheProvider`     | `eridu-tech/cache/no-op-cache-adapter`   | `noOpCache`      | Registers a no-op adapter.                                                                                                                                                               |
| `redisCacheProvider`    | `eridu-tech/cache/redis-cache-adapter`   | `redisCache`     | `database` and `serde` are DI tokens; calls `init()` after `container.init()`.                                                                                                           |
| `kyselyCacheProvider`   | `eridu-tech/cache/kysely-cache-adapter`  | `kyselyCache`    | `database` and `serde` are DI tokens; calls `init()` after `container.init()`.                                                                                                           |
| `mongodbCacheProvider`  | `eridu-tech/cache/mongodb-cache-adapter` | `mongodbCache`   | `database` and `serde` are DI tokens; calls `init()` after `container.init()`.                                                                                                           |

```ts file=./samples/cache-providers.ts

```

## Usage

### 1. Using the default adapter

```ts file=./samples/cache-resolver-di-factory-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/cache-resolver-di-factory-specific-adapter.ts

```

## Using it with the middlewares

Because the proxy implements `ICacheResolver`, it can be passed straight to the [cache middleware factories](/docs/components/storage/cache/cache_middlewares/):

```ts file=./samples/cache-resolver-di-factory-with-middleware.ts

```

## Further information

For further information refer to [`eridu-tech/cache`](/api/cache/core/) API docs.
