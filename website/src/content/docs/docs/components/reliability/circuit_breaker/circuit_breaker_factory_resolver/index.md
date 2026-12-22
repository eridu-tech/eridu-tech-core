---
title: "CircuitBreaker provider resolver classes"
description: "The CircuitBreakerFactoryResolver class provides a flexible way to configure and switch between different circuit-breaker adapters at runtime."
sidebar:
    label: "Resolver classes"
    order: 2
tags:
    - "circuitbreaker"
    - "resolvers"
seo:
    keywords:
        - "CircuitBreaker"
        - "Resolvers"
---

## pro

The `CircuitBreakerFactoryResolver` class provides a flexible way to configure and switch between different circuit-breaker adapters at runtime.

### Initial configuration

To begin using the `CircuitBreakerFactoryResolver`, You will need to register all required adapters during initialization.

```ts file=./samples/circuit-breaker-factory-resolver-initial-config.ts

```

### Usage

#### 1. Using the default adapter

```ts file=./samples/circuit-breaker-factory-resolver-default-adapter.ts

```

> [!CAUTION]
>
> Note that if you dont set a default adapter, an error will be thrown.

#### 2. Specifying an adapter explicitly

```ts file=./samples/circuit-breaker-factory-resolver-specific-adapter.ts

```

> [!CAUTION]
>
> Note that if you specify a non-existent adapter, an error will be thrown.

## Further information

For further information refer to [`eridu-tech/circuit-breaker`](https://eridu-tech.github.io/eridu-tech-core/modules/CircuitBreaker.html) API docs.
