---
title: "DI Integration"
description: "The ProxyRateLimiterFactoryResolver class creates an IRateLimiterFactoryResolver whose underlying resolver is resolved from a DI container through its g..."
sidebar:
    label: "DI integration"
    order: 9
tags:
    - "ratelimiter"
    - "di"
    - "dependency-injection"
seo:
    title: "RateLimiter DI Integration"
    keywords:
        - "RateLimiter"
        - "DI"
        - "Dependency injection"
---

The `ProxyRateLimiterFactoryResolver` class creates an [`IRateLimiterFactoryResolver`](/docs/components/reliability/rate-limiter/rate_limiter_factory_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback.

The `get` setting must be a plain function.

> [!NOTE]
>
> See the [`ProxyRateLimiterFactoryResolverSettings`](/api/rate-limiter/core/type-aliases/proxyratelimiterfactoryresolversettings/) API docs for the settings type signature and the [`ProxyResolverSettings`](/api/utilities/contracts/type-aliases/proxyresolversettings/) type it builds on.

The returned proxy implements both `IRateLimiterFactoryResolver` and `IRateLimiterFactory`. `use` selects an adapter on the resolved `RateLimiterFactoryResolver`, `create` creates a rate limiter through the resolver's default adapter, and `clear` removes every entry through the resolved resolver's default adapter.

> [!NOTE]
>
> See the [`IRateLimiterFactoryResolver`](/api/rate-limiter/contracts/type-aliases/iratelimiterfactoryresolver/) and [`IRateLimiterFactory`](/api/rate-limiter/contracts/type-aliases/iratelimiterfactory/) API docs for the complete method signatures.

The proxy is wired to the container during `container.init()`. Create it **before** calling `init()`; calling `use()`, `create()` or `clear()` before the container is initialized throws an error.

## Initial configuration

Set up the memory and Redis rate-limiter adapters, create the container, then register the `RateLimiterFactoryResolver` and wrap it with `ProxyRateLimiterFactoryResolver`:

#### 1. Set up the memory rate-limiter adapter

```ts file=./samples/memory-rate-limiter-adapter.ts

```

#### 2. Set up the Redis rate-limiter adapter

```ts file=./samples/redis-rate-limiter-adapter.ts

```

#### 3. Create the dependency injection container

```ts file=./samples/container.ts

```

#### 4. Register and initialize the rate-limiter factory resolver

```ts file=./samples/rate-limiter-factory-resolver-di-factory.ts

```

## Usage

### 1. Using the default adapter

```ts file=./samples/rate-limiter-factory-resolver-di-factory-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/rate-limiter-factory-resolver-di-factory-specific-adapter.ts

```

## Using it with the middlewares

Because the proxy implements `IRateLimiterFactoryResolver`, it can be passed straight to the [rate-limiter middleware factories](/docs/components/reliability/rate-limiter/rate_limiter_middlewares/):

```ts file=./samples/rate-limiter-factory-resolver-di-factory-with-middleware.ts

```

## Provider functions

Every rate-limiter adapter and the factory resolver have a DI provider function exported from their module entry point:

- [`kyselyRateLimiterProvider`](/api/rate-limiter/kysely-rate-limiter-adapter/functions/kyselyratelimiterprovider/) — `eridu-tech/rate-limiter/kysely-rate-limiter-adapter` — exposes `kyselyRateLimiter`
- [`memoryRateLimiterProvider`](/api/rate-limiter/memory-rate-limiter-adapter/functions/memoryratelimiterprovider/) — `eridu-tech/rate-limiter/memory-rate-limiter-adapter` — exposes `memoryRateLimiter`
- [`mongodbRateLimiterProvider`](/api/rate-limiter/mongodb-rate-limiter-adapter/functions/mongodbratelimiterprovider/) — `eridu-tech/rate-limiter/mongodb-rate-limiter-adapter` — exposes `mongodbRateLimiter`
- [`noOpRateLimiterProvider`](/api/rate-limiter/no-op-rate-limiter-adapter/functions/noopratelimiterprovider/) — `eridu-tech/rate-limiter/no-op-rate-limiter-adapter` — exposes `noOpRateLimiter`
- [`redisRateLimiterProvider`](/api/rate-limiter/redis-rate-limiter-adapter/functions/redisratelimiterprovider/) — `eridu-tech/rate-limiter/redis-rate-limiter-adapter` — exposes `redisRateLimiter`
- [`rateLimiterFactoryResolverProvider`](/api/rate-limiter/core/functions/ratelimiterfactoryresolverprovider/) — `eridu-tech/rate-limiter` — exposes `rateLimiterFactoryResolver`

The database-backed providers (`kyselyRateLimiterProvider`, `mongodbRateLimiterProvider` and `redisRateLimiterProvider`) resolve `database` as a DI token, accept the remaining adapter settings, and call `init()` after `container.init()`. `memoryRateLimiterProvider` accepts the memory adapter settings and calls `deInit()` when the container deinitializes, while `noOpRateLimiterProvider` takes no settings. `rateLimiterFactoryResolverProvider` resolves each adapter alias from DI tokens and calls `resolver.init()` after `container.init()`.

> [!NOTE]
>
> See the linked provider function API docs for their signatures and the [`RateLimiterFactoryResolverProviderSettings`](/api/rate-limiter/core/type-aliases/ratelimiterfactoryresolverprovidersettings/) API docs for the resolver provider settings type signature.

## Further information

For further information refer to [`eridu-tech/rate-limiter`](/api/rate-limiter/core/) API docs.
