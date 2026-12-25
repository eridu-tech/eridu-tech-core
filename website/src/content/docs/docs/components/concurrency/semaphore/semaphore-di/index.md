---
title: "DI Integration"
description: "The ProxySemaphoreFactoryResolver class creates an ISemaphoreFactoryResolver whose underlying resolver is resolved from a DI container through its get c..."
sidebar:
    label: "DI integration"
    order: 7
tags:
    - "semaphore"
    - "di"
    - "dependency-injection"
seo:
    title: "Semaphore DI Integration"
    keywords:
        - "Semaphore"
        - "DI"
        - "Dependency injection"
---

The `ProxySemaphoreFactoryResolver` class creates an [`ISemaphoreFactoryResolver`](/docs/components/concurrency/semaphore/semaphore_factory_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback. `ProxySemaphoreFactoryResolver` and `SemaphoreFactoryResolver` are exported from `eridu-tech/semaphore`.

`ProxySemaphoreFactoryResolverSettings` accepts the `get` callback, and the optional `defaultTtl` and `createSlotId` settings that fall back to the same defaults as `SemaphoreFactory`. Pass a plain function as `get`, such as `() => container.resolveOrFail(token)`.

> [!NOTE]
>
> See the [`ProxySemaphoreFactoryResolverSettings`](/api/semaphore/core/type-aliases/proxysemaphorefactoryresolversettings/) API docs for the settings type signature, fields, and the [`ProxyResolverSettings`](/api/utilities/contracts/type-aliases/proxyresolversettings/) type it builds on.

The returned proxy implements both `ISemaphoreFactoryResolver` and `ISemaphoreFactory`. `use` selects an adapter on the resolved `SemaphoreFactoryResolver`, `create` creates a semaphore through the resolver's default adapter, and `clear` removes every entry through the resolver's default adapter.

> [!NOTE]
>
> See the [`ISemaphoreFactoryResolver`](/api/semaphore/contracts/type-aliases/isemaphorefactoryresolver/) and [`ISemaphoreFactory`](/api/semaphore/contracts/type-aliases/isemaphorefactory/) API docs for the complete method signatures.

The proxy is wired to the container during `container.init()`. Create it **before** calling `init()`; calling `use()`, `create()` or `clear()` before the container is initialized throws an error.

## Initial configuration

Set up the memory and Redis semaphore adapters, create the container, then register the `SemaphoreFactoryResolver` and wrap it with `ProxySemaphoreFactoryResolver`:

#### 1. Set up the memory semaphore adapter

```ts file=./samples/memory-semaphore-adapter.ts

```

#### 2. Set up the Redis semaphore adapter

```ts file=./samples/redis-semaphore-adapter.ts

```

#### 3. Create the dependency injection container

```ts file=./samples/container.ts

```

#### 4. Register and initialize the semaphore factory resolver

```ts file=./samples/semaphore-factory-resolver-di-factory.ts

```

## Usage

### 1. Using the default adapter

```ts file=./samples/semaphore-factory-resolver-di-factory-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/semaphore-factory-resolver-di-factory-specific-adapter.ts

```

## Using it with the middlewares

Because the proxy implements `ISemaphoreFactoryResolver`, it can be passed straight to the [semaphore middleware factories](/docs/components/concurrency/semaphore/semaphore_middlewares/):

```ts file=./samples/semaphore-factory-resolver-di-factory-with-middleware.ts

```

## Provider functions

Each semaphore adapter and the resolver have a DI provider function. Adapter provider functions are exported from their adapter entrypoints, and `semaphoreFactoryResolverProvider` is exported from `eridu-tech/semaphore`.

- `memorySemaphoreProvider` — `eridu-tech/semaphore/memory-semaphore-adapter` — exposes the `memorySemaphore` token; accepts an optional `map` and clears the adapter state when the container is deinitialized.
- `redisSemaphoreProvider` — `eridu-tech/semaphore/redis-semaphore-adapter` — exposes the `redisSemaphore` token; `database` is a DI token and `init()` is called after the container is initialized.
- `mongodbSemaphoreProvider` — `eridu-tech/semaphore/mongodb-semaphore-adapter` — exposes the `mongodbSemaphore` token; `database` is a DI token and `init()` is called after the container is initialized.
- `kyselySemaphoreProvider` — `eridu-tech/semaphore/kysely-semaphore-adapter` — exposes the `kyselySemaphore` token; `database` is a DI token and `init()` is called after the container is initialized.
- `noOpSemaphoreProvider` — `eridu-tech/semaphore/no-op-semaphore-adapter` — exposes the `noOpSemaphore` token; takes no settings.
- `toSemaphoreProvider` — `eridu-tech/semaphore/to-semaphore-adapter` — exposes the `toSemaphore` token; `sharedLockAdapter` is a DI token for the wrapped [`ISharedLockAdapter`](/api/shared-lock/contracts/type-aliases/isharedlockadapter/).
- `semaphoreFactoryResolverProvider` — `eridu-tech/semaphore` — exposes the `semaphoreFactoryResolver` token; `adapters` is a map of DI tokens and the resolver is initialized after the container is initialized.

Registering the memory adapter provider:

```ts file=./samples/memory-semaphore-provider.ts

```

## Further information

For further information refer to [`eridu-tech/semaphore`](/api/semaphore/core/) API docs.
