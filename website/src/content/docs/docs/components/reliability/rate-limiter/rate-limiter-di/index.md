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

The [`ProxyRateLimiterFactoryResolver`](/api/rate-limiter/core/classes/proxyratelimiterfactoryresolver/) class creates an [`IRateLimiterFactoryResolver`](/docs/components/reliability/rate-limiter/rate_limiter_factory_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback.

## Initial configuration

### 1. Create the dependency injection container

```ts file=./samples/container.ts

```

### 2. Register the provider

[`rateLimiterFactoryResolverProvider`](/api/rate-limiter/core/functions/ratelimiterfactoryresolverprovider/) registers a [`RateLimiterFactoryResolver`](/api/rate-limiter/core/classes/ratelimiterfactoryresolver/) in the container and returns a `rateLimiterFactoryResolver` token. The provider registers the resolver and initializes it after container initialization.

```ts file=./samples/register-rate-limiter-factory-resolver-provider.ts

```

### 3. Create the proxy

```ts file=./samples/rate-limiter-factory-resolver-di-factory.ts

```

## Usage

The examples below are minimal. For full behavior and validation rules, see the [RateLimiter usage guide](/docs/components/reliability/rate-limiter/rate_limiter_usage/).

### 1. Using the default adapter

```ts file=./samples/rate-limiter-factory-resolver-di-factory-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/rate-limiter-factory-resolver-di-factory-specific-adapter.ts

```

### 3. Using it with the middlewares

Because the proxy implements `IRateLimiterFactoryResolver`, it can be passed straight to the [rate-limiter middleware factories](/docs/components/reliability/rate-limiter/rate_limiter_middlewares/):

```ts file=./samples/rate-limiter-factory-resolver-di-factory-with-middleware.ts

```

## Further information

For further information refer to [`rate-limiter`](/api/rate-limiter/) API docs.
