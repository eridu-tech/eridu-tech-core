---
title: "DI Integration"
description: "The ProxyLockFactoryResolver class creates an ILockFactoryResolver whose underlying resolver is resolved from a DI container through its get callback."
sidebar:
    label: "DI integration"
    order: 7
tags:
    - "lock"
    - "di"
    - "dependency-injection"
seo:
    title: "Lock DI Integration"
    keywords:
        - "Lock"
        - "DI"
        - "Dependency injection"
---

The [`ProxyLockFactoryResolver`](/api/lock/core/classes/proxylockfactoryresolver/) class creates an [`ILockFactoryResolver`](/docs/components/concurrency/lock/lock_factory_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback.

## Initial configuration

### 1. Create the dependency injection container

```ts file=./samples/container.ts

```

### 2. Register the provider

[`lockFactoryResolverProvider`](/api/lock/core/functions/lockfactoryresolverprovider/) registers a [`LockFactoryResolver`](/api/lock/core/classes/lockfactoryresolver/) in the container and returns a `lockFactoryResolver` token. The provider registers the resolver and initializes it after container initialization.

```ts file=./samples/register-lock-factory-resolver-provider.ts

```

### 3. Create the proxy

```ts file=./samples/lock-factory-resolver-di-factory.ts

```

## Usage

The examples below are minimal. For full behavior and validation rules, see the [Lock usage guide](/docs/components/concurrency/lock/lock_usage/).

### 1. Using the default adapter

```ts file=./samples/lock-factory-resolver-di-factory-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/lock-factory-resolver-di-factory-specific-adapter.ts

```

### 3. Using it with the middlewares

Because the proxy implements `ILockFactoryResolver`, it can be passed straight to the [lock middleware factories](/docs/components/concurrency/lock/lock_middlewares/):

```ts file=./samples/lock-factory-resolver-di-factory-with-middleware.ts

```

## Further information

For further information refer to [`lock`](/api/lock/) API docs.
