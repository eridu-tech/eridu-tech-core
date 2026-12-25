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

The [`ProxyCircuitBreakerFactoryResolver`](/api/circuit-breaker/core/classes/proxycircuitbreakerfactoryresolver/) class creates an [`ICircuitBreakerFactoryResolver`](/docs/components/reliability/circuit_breaker/circuit_breaker_factory_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback.

## Initial configuration

### 1. Create the dependency injection container

```ts file=./samples/container.ts

```

### 2. Register the provider

[`circuitBreakerFactoryResolverProvider`](/api/circuit-breaker/core/functions/circuitbreakerfactoryresolverprovider/) registers a [`CircuitBreakerFactoryResolver`](/api/circuit-breaker/core/classes/circuitbreakerfactoryresolver/) in the container and returns a `circuitBreakerFactoryResolver` token. The provider registers the resolver and initializes it after container initialization.

```ts file=./samples/register-circuit-breaker-factory-resolver-provider.ts

```

### 3. Create the proxy

```ts file=./samples/circuit-breaker-factory-resolver-di-factory.ts

```

## Usage

The examples below are minimal. For full behavior and validation rules, see the [CircuitBreaker usage guide](/docs/components/reliability/circuit_breaker/circuit_breaker_usage/).

### 1. Using the default adapter

```ts file=./samples/circuit-breaker-factory-resolver-di-factory-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/circuit-breaker-factory-resolver-di-factory-specific-adapter.ts

```

### 3. Using it with the middlewares

Because the proxy implements `ICircuitBreakerFactoryResolver`, it can be passed straight to the [circuit-breaker middleware factories](/docs/components/reliability/circuit_breaker/circuit_breaker_middlewares/):

```ts file=./samples/circuit-breaker-factory-resolver-di-factory-with-middleware.ts

```

## Further information

For further information refer to [`circuit-breaker`](/api/circuit-breaker/) API docs.
