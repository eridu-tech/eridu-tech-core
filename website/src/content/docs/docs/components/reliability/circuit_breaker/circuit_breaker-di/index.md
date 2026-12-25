---
title: "DI Integration"
description: "The ProxyCircuitBreakerFactoryResolver class creates an ICircuitBreakerFactoryResolver whose underlying resolver is resolved from a DI container through..."
sidebar:
    label: "DI integration"
    order: 9
tags:
    - "circuitbreaker"
    - "di"
    - "dependency-injection"
seo:
    title: "CircuitBreaker DI Integration"
    keywords:
        - "CircuitBreaker"
        - "DI"
        - "Dependency injection"
---

The `ProxyCircuitBreakerFactoryResolver` class creates an [`ICircuitBreakerFactoryResolver`](/docs/components/reliability/circuit_breaker/circuit_breaker_factory_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback.

The returned proxy implements `ICircuitBreakerFactoryResolver`, which extends `ICircuitBreakerFactory`. `use` selects an adapter on the resolved `CircuitBreakerFactoryResolver`, `create` creates a circuit breaker through the resolver's default adapter, and `clear` removes every entry managed by the resolver's default adapter.

The `get` setting only accepts plain functions.

> [!NOTE]
>
> See the [`ICircuitBreakerFactoryResolver`](/api/circuit-breaker/contracts/type-aliases/icircuitbreakerfactoryresolver/), [`ICircuitBreakerFactory`](/api/circuit-breaker/contracts/type-aliases/icircuitbreakerfactory/), and [`ProxyCircuitBreakerFactoryResolverSettings`](/api/circuit-breaker/core/type-aliases/proxycircuitbreakerfactoryresolversettings/) API docs for their signatures and the [`ProxyResolverSettings`](/api/utilities/contracts/type-aliases/proxyresolversettings/) type it builds on.

The proxy is wired to the container during `container.init()`. Create it **before** calling `init()`; calling `use()`, `create()` or `clear()` before the container is initialized throws an error.

## Initial configuration

Set up the memory and Redis circuit-breaker adapters, create the container, then register the `CircuitBreakerFactoryResolver` and wrap it with `ProxyCircuitBreakerFactoryResolver`:

#### 1. Set up the memory circuit-breaker adapter

```ts file=./samples/memory-circuit-breaker-adapter.ts

```

#### 2. Set up the Redis circuit-breaker adapter

```ts file=./samples/redis-circuit-breaker-adapter.ts

```

#### 3. Create the dependency injection container

```ts file=./samples/container.ts

```

#### 4. Register and initialize the circuit-breaker factory resolver

```ts file=./samples/circuit-breaker-factory-resolver-di-factory.ts

```

## Usage

### 1. Using the default adapter

```ts file=./samples/circuit-breaker-factory-resolver-di-factory-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/circuit-breaker-factory-resolver-di-factory-specific-adapter.ts

```

## Using it with the middlewares

Because the proxy implements `ICircuitBreakerFactoryResolver`, it can be passed straight to the [circuit-breaker middleware factories](/docs/components/reliability/circuit_breaker/circuit_breaker_middlewares/):

```ts file=./samples/circuit-breaker-factory-resolver-di-factory-with-middleware.ts

```

## Provider functions {#provider_functions}

Adapter providers and the resolver provider are exported from their module entrypoints. Each `database` setting and each entry of `adapters` is a DI token resolved from the container.

- [`memoryCircuitBreakerProvider`](/api/circuit-breaker/memory-circuit-breaker-adapter/functions/memorycircuitbreakerprovider/) — `eridu-tech/circuit-breaker/memory-circuit-breaker-adapter`; registers `memoryCircuitBreaker` and calls the adapter's synchronous `deInit()` when the container is deinitialized.
- [`redisCircuitBreakerProvider`](/api/circuit-breaker/redis-circuit-breaker-adapter/functions/rediscircuitbreakerprovider/) — `eridu-tech/circuit-breaker/redis-circuit-breaker-adapter`; registers `redisCircuitBreaker` and calls `init()` after container initialization.
- [`mongodbCircuitBreakerProvider`](/api/circuit-breaker/mongodb-circuit-breaker-adapter/functions/mongodbcircuitbreakerprovider/) — `eridu-tech/circuit-breaker/mongodb-circuit-breaker-adapter`; registers `mongodbCircuitBreaker` and calls `init()` after container initialization.
- [`kyselyCircuitBreakerProvider`](/api/circuit-breaker/kysely-circuit-breaker-adapter/functions/kyselycircuitbreakerprovider/) — `eridu-tech/circuit-breaker/kysely-circuit-breaker-adapter`; registers `kyselyCircuitBreaker` and calls `init()` after container initialization.
- [`noOpCircuitBreakerProvider`](/api/circuit-breaker/no-op-circuit-breaker-adapter/functions/noopcircuitbreakerprovider/) — `eridu-tech/circuit-breaker/no-op-circuit-breaker-adapter`; registers `noOpCircuitBreaker`.
- [`circuitBreakerFactoryResolverProvider`](/api/circuit-breaker/core/functions/circuitbreakerfactoryresolverprovider/) — `eridu-tech/circuit-breaker`; registers `circuitBreakerFactoryResolver` and calls `init()` on the resolver after container initialization.

The provider settings accept the same adapter or resolver options as their constructors, except `database` (adapter providers) and `adapters` (resolver provider) take DI tokens.

> [!NOTE]
>
> See the linked provider function API docs for their signatures and the [`CircuitBreakerFactoryResolverProviderSettings`](/api/circuit-breaker/core/type-aliases/circuitbreakerfactoryresolverprovidersettings/) API docs for the resolver provider settings type signature.

> [!NOTE]
>
> The Redis, MongoDB and Kysely providers run `init()` automatically after `container.init()`. The memory provider clears its state before deinitialization; the MongoDB and Kysely providers do not drop their schema on container deinitialization, so call `deInit()` on the resolved adapter when you need to remove it.

## Further information

For further information refer to [`eridu-tech/circuit-breaker`](/api/circuit-breaker/core/) API docs.
