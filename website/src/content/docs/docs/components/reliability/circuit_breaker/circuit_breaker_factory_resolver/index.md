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

`ICircuitBreakerFactoryResolver` extends `ICircuitBreakerFactory` with `use`, so a resolver can be used directly as a factory. `CircuitBreakerFactoryResolver` implements `create` and `clear` by delegating to `use()`, which selects the default adapter.

> [!NOTE]
>
> See the [`ICircuitBreakerFactoryResolver`](/api/circuit-breaker/contracts/type-aliases/icircuitbreakerfactoryresolver/) and [`ICircuitBreakerFactory`](/api/circuit-breaker/contracts/type-aliases/icircuitbreakerfactory/) API docs for the complete method signatures.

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

#### 3. Creating through the resolver directly

`create` delegates to the default adapter.

```ts file=./samples/circuit-breaker-factory-resolver-direct-create.ts

```

#### 4. Clearing circuit breakers

`clear` removes every entry managed by the default adapter. Call `use(adapterName).clear()` to clear another registered adapter.

```ts file=./samples/circuit-breaker-factory-resolver-clear.ts

```

## Further information

For further information refer to [`eridu-tech/circuit-breaker`](/api/circuit-breaker/core/) API docs.
