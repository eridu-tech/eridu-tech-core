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

The returned proxy implements both `IRateLimiterFactoryResolver` and `IRateLimiterFactory`:

- `use(adapterName)` selects an adapter on the resolved `RateLimiterFactoryResolver`.
- `create(key, settings)` creates a rate limiter through the resolver's default adapter.

The proxy is wired to the container during `container.init()`. Create it **before** calling `init()`; calling `use()` or `create()` before the container is initialized throws an error.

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

## Further information

For further information refer to [`eridu-tech/rate-limiter`](https://eridu-tech.github.io/eridu-tech-core/modules/RateLimiter.html) API docs.
