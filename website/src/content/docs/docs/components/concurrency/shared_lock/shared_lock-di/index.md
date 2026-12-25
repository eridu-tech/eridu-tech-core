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

The returned proxy implements `ISharedLockFactoryResolver`, which extends `ISharedLockFactory`. `use` selects an adapter on the resolved `SharedLockFactoryResolver`, `create` creates a shared lock through the resolver's default adapter, and `clear` removes every shared-lock entry managed by the resolver's default adapter.

Locks created through the proxy are `ProxySharedLock` instances and implement `ISharedLock`, including `runReaderStream` and `runWriterStream`.

The `get` setting is a container-agnostic plain function called on every operation. The optional `defaultTtl` and `createLockId` settings are also accepted and fall back to the same defaults as `SharedLockFactory`. `ProxySharedLockFactoryResolver` is exported from `eridu-tech/shared-lock`.

> [!NOTE]
>
> See the [`ISharedLockFactoryResolver`](/api/shared-lock/contracts/type-aliases/isharedlockfactoryresolver/), [`ISharedLockFactory`](/api/shared-lock/contracts/type-aliases/isharedlockfactory/), and [`ProxySharedLockFactoryResolverSettings`](/api/shared-lock/core/type-aliases/proxysharedlockfactoryresolversettings/) API docs for their signatures and the [`ProxyResolverSettings`](/api/utilities/contracts/type-aliases/proxyresolversettings/) type they build on.

The proxy is wired to the container during `container.init()`. Create it **before** calling `init()`; calling a shared-lock operation or `clear()` before the container is initialized throws an error.

## Initial configuration

Set up the memory and Redis shared-lock adapters, create the container, then register the `SharedLockFactoryResolver` and wrap it with `ProxySharedLockFactoryResolver`:

#### 1. Set up the memory shared-lock adapter

```ts file=./samples/memory-shared-lock-adapter.ts

```

#### 2. Set up the Redis shared-lock adapter

```ts file=./samples/redis-shared-lock-adapter.ts

```

#### 3. Create the dependency injection container

```ts file=./samples/container.ts

```

#### 4. Register and initialize the shared-lock factory resolver

```ts file=./samples/shared-lock-factory-resolver-di-factory.ts

```

## Provider functions

Every shared-lock implementation has a provider function exported from its module entrypoint, so no dedicated provider subpath is needed:

| Provider function                   | Entrypoint                                           | Registered token            | Notes                                                                                                                                                                                                   |
| ----------------------------------- | ---------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sharedLockFactoryResolverProvider` | `eridu-tech/shared-lock`                             | `sharedLockFactoryResolver` | Registers a `SharedLockFactoryResolver`; resolved adapter tokens from `adapters` plus `defaultAdapter`, factory settings and `enhance` are accepted. Initializes the resolver after `container.init()`. |
| `memorySharedLockProvider`          | `eridu-tech/shared-lock/memory-shared-lock-adapter`  | `memorySharedLock`          | Accepts `map` and `enhance`; calls `deInit()` on container de-init.                                                                                                                                     |
| `noOpSharedLockProvider`            | `eridu-tech/shared-lock/no-op-shared-lock-adapter`   | `noOpSharedLock`            | Registers a no-op adapter.                                                                                                                                                                              |
| `redisSharedLockProvider`           | `eridu-tech/shared-lock/redis-shared-lock-adapter`   | `redisSharedLock`           | `database` is a DI token; accepts `useShardingKey` and `enhance`; calls `init()` after `container.init()`.                                                                                              |
| `kyselySharedLockProvider`          | `eridu-tech/shared-lock/kysely-shared-lock-adapter`  | `kyselySharedLock`          | `database` is a DI token; accepts `enhance`; calls `init()` after `container.init()`.                                                                                                                   |
| `mongodbSharedLockProvider`         | `eridu-tech/shared-lock/mongodb-shared-lock-adapter` | `mongodbSharedLock`         | `database` is a DI token; accepts `collectionName`, `collectionSettings` and `enhance`; calls `init()` after `container.init()`.                                                                        |

```ts file=./samples/shared-lock-providers.ts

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

For further information refer to [`eridu-tech/shared-lock`](/api/shared-lock/core/) API docs.
