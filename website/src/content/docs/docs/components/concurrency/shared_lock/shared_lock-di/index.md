---
title: "DI Integration"
description: "The ProxySharedLockFactoryResolver class creates an ISharedLockFactoryResolver whose underlying resolver is resolved from a DI container through its get..."
sidebar:
    label: "DI integration"
    order: 7
tags:
    - "sharedlock"
    - "di"
    - "dependency-injection"
seo:
    title: "SharedLock DI Integration"
    keywords:
        - "SharedLock"
        - "DI"
        - "Dependency injection"
---

The `ProxySharedLockFactoryResolver` class creates an [`ISharedLockFactoryResolver`](/docs/components/concurrency/shared_lock/shared_lock_factory_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback.

The returned proxy implements both `ISharedLockFactoryResolver` and `ISharedLockFactory`:

- `use(adapterName)` selects an adapter on the resolved `SharedLockFactoryResolver`.
- `create(key, settings)` creates a shared lock through the resolver's default adapter.

The proxy is wired to the container during `container.init()`. Create it **before** calling `init()`; calling `use()` or `create()` before the container is initialized throws an error.

## Initial configuration

Set up the memory and Redis shared-lock adapters, create the container, then register the `SharedLockFactoryResolver` and wrap it with `ProxySharedLockFactoryResolver`:

#### 1. Set up the memory shared-lock adapter

```ts file=./samples/memory-shared-lock.adapter.ts

```

#### 2. Set up the Redis shared-lock adapter

```ts file=./samples/redis-shared-lock.adapter.ts

```

#### 3. Create the dependency injection container

```ts file=./samples/container.ts

```

#### 4. Register and initialize the shared-lock factory resolver

```ts file=./samples/shared-lock-factory-resolver-di-factory.ts

```

## Usage

### 1. Using the default adapter

```ts file=./samples/shared-lock-factory-resolver-di-factory-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/shared-lock-factory-resolver-di-factory-specific-adapter.ts

```

## Using it with the middlewares

Because the proxy implements `ISharedLockFactoryResolver`, it can be passed straight to the [shared-lock middleware factories](/docs/components/concurrency/shared_lock/shared_lock_middlewares/):

```ts file=./samples/shared-lock-factory-resolver-di-factory-with-middleware.ts

```

## Further information

For further information refer to [`eridu-tech/shared-lock`](https://eridu-tech.github.io/eridu-tech-core/modules/SharedLock.html) API docs.
