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

The `ProxyLockFactoryResolver` class creates an [`ILockFactoryResolver`](/docs/components/concurrency/lock/lock_factory_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback.

The returned proxy implements both `ILockFactoryResolver` and `ILockFactory`:

- `use(adapterName)` selects an adapter on the resolved `LockFactoryResolver`.
- `create(key, settings)` creates a lock through the resolver's default adapter.

The proxy is wired to the container during `container.init()`. Create it **before** calling `init()`; calling `use()` or `create()` before the container is initialized throws an error.

## Initial configuration

Set up the memory and Redis lock adapters, create the container, then register the `LockFactoryResolver` and wrap it with `ProxyLockFactoryResolver`:

#### 1. Set up the memory lock adapter

```ts file=./samples/memory-lock.adapter.ts

```

#### 2. Set up the Redis lock adapter

```ts file=./samples/redis-lock.adapter.ts

```

#### 3. Create the dependency injection container

```ts file=./samples/container.ts

```

#### 4. Register and initialize the lock factory resolver

```ts file=./samples/lock-factory-resolver-di-factory.ts

```

## Usage

### 1. Using the default adapter

```ts file=./samples/lock-factory-resolver-di-factory-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/lock-factory-resolver-di-factory-specific-adapter.ts

```

## Using it with the middlewares

Because the proxy implements `ILockFactoryResolver`, it can be passed straight to the [lock middleware factories](/docs/components/concurrency/lock/lock_middlewares/):

```ts file=./samples/lock-factory-resolver-di-factory-with-middleware.ts

```

## Further information

For further information refer to [`eridu-tech/lock`](https://eridu-tech.github.io/eridu-tech-core/modules/Lock.html) API docs.
