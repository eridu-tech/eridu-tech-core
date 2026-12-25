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

The `ProxyLockFactoryResolver` class creates an `ILockFactoryResolver` whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback. Import it from `eridu-tech/lock`.

Its settings accept the `get` callback as well as the optional `defaultTtl` and `createLockId` settings.

> [!NOTE]
>
> See the [`ProxyLockFactoryResolverSettings`](/api/lock/core/type-aliases/proxylockfactoryresolversettings/) API docs for the settings type signature, fields, and the [`ProxyResolverSettings`](/api/utilities/contracts/type-aliases/proxyresolversettings/) type it builds on.

The returned proxy implements `ILockFactoryResolver`, which extends `ILockFactory`. `use` selects an adapter on the resolved `LockFactoryResolver` and returns a lightweight lock factory whose locks implement `ILock` (including `runStream`). `create` creates a lock through the resolver's default adapter, and `clear` removes every lock entry managed by the resolver's default adapter.

> [!NOTE]
>
> See the [`ILockFactoryResolver`](/api/lock/contracts/type-aliases/ilockfactoryresolver/) and [`ILockFactory`](/api/lock/contracts/type-aliases/ilockfactory/) API docs for the complete method signatures.

The proxy is wired to the container during `container.init()`. Create it **before** calling `init()`; calling `use()` or `create()` before the container is initialized throws an error.

## Initial configuration

Set up the memory and Redis lock adapters, create the container, then register the `LockFactoryResolver` and wrap it with `ProxyLockFactoryResolver`:

#### 1. Set up the memory lock adapter

```ts file=./samples/memory-lock-adapter.ts

```

#### 2. Set up the Redis lock adapter

```ts file=./samples/redis-lock-adapter.ts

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

## Provider functions

Every lock implementation ships with a DI provider function. Resolver providers are exported from `eridu-tech/lock` and adapter providers are exported from the adapter module entry points.

- `lockFactoryResolverProvider` — `eridu-tech/lock` — registers a `LockFactoryResolver` exposed as `lockFactoryResolver`. `adapters` maps names to adapter DI tokens, `defaultAdapter` is optional, and the resolver is initialized after `container.init()`.
- `memoryLockProvider` — `eridu-tech/lock/memory-lock-adapter` — registers a `MemoryLockAdapter` exposed as `memoryLock`. Accepts an optional `map` and clears the adapter state when the container is deinitialized.
- `mongodbLockProvider` — `eridu-tech/lock/mongodb-lock-adapter` — registers a `MongodbLockAdapter` exposed as `mongodbLock`. The `database` setting is a DI token and `init()` runs after `container.init()`.
- `redisLockProvider` — `eridu-tech/lock/redis-lock-adapter` — registers a `RedisLockAdapter` exposed as `redisLock`. The `database` setting is a DI token and `init()` runs after `container.init()`.
- `kyselyLockProvider` — `eridu-tech/lock/kysely-lock-adapter` — registers a `KyselyLockAdapter` exposed as `kyselyLock`. The `database` setting is a DI token and the schema is created (`init()`) after `container.init()`.
- `noOpLockProvider` — `eridu-tech/lock/no-op-lock-adapter` — registers a `NoOpLockAdapter` exposed as `noOpLock`.
- `toLockProvider` — `eridu-tech/lock/to-lock-adapter` — registers a `ToLockAdapter` exposed as `toLock`. The `sharedLockAdapter` setting is a DI token resolving the wrapped `ISharedLockAdapter`.

The providers that accept settings also support the `enhance` setting for applying middleware and plugins.

## Further information

For further information refer to [`eridu-tech/lock`](/api/lock/core/) API docs.
