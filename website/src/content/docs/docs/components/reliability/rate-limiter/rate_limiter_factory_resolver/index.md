---
title: "RateLimiter resolver factory classes"
description: "The RateLimiterFactoryResolver class provides a flexible way to configure and switch between different rate-limiter adapters at runtime."
sidebar:
    label: "Resolver classes"
    order: 2
tags:
    - "ratelimiter"
    - "resolvers"
seo:
    keywords:
        - "RateLimiter"
        - "Resolvers"
---

## RateLimiterFactoryResolver

The `RateLimiterFactoryResolver` class provides a flexible way to configure and switch between different rate-limiter adapters at runtime.

The [`IRateLimiterFactoryResolver`](/api/rate-limiter/contracts/type-aliases/iratelimiterfactoryresolver/) contract extends `IRateLimiterFactory` with `use`, so a resolver can be used directly as a factory. `RateLimiterFactoryResolver` implements `create` and `clear` by delegating to `use()`, so direct calls use the registered default adapter.

> [!NOTE]
>
> See the [`IRateLimiterFactoryResolver`](/api/rate-limiter/contracts/type-aliases/iratelimiterfactoryresolver/) and [`IRateLimiterFactory`](/api/rate-limiter/contracts/type-aliases/iratelimiterfactory/) API docs for the complete method signatures.

### Initial configuration

To begin using the `RateLimiterFactoryResolver`, You will need to register all required adapters during initialization.

```ts file=./samples/rate-limiter-factory-resolver-initial-config.ts

```

### Usage

#### 1. Using the default adapter

```ts file=./samples/rate-limiter-factory-resolver-default-adapter.ts

```

> [!CAUTION]
>
> Note that if you dont set a default adapter, an error will be thrown.

#### 2. Specifying an adapter explicitly

```ts file=./samples/rate-limiter-factory-resolver-specific-adapter.ts

```

> [!CAUTION]
>
> Note that if you specify a non-existent adapter, an error will be thrown.

#### 3. Using the resolver directly as a factory

`create` and `clear` delegate to `use()`, so they use the default adapter:

```ts file=./samples/rate-limiter-factory-resolver-direct-factory.ts

```

## Further information

For further information refer to [`eridu-tech/rate-limiter`](/api/rate-limiter/core/) API docs.
