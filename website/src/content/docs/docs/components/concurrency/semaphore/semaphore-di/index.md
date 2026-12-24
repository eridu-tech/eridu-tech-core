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

The `ProxySemaphoreFactoryResolver` class creates an [`ISemaphoreFactoryResolver`](/docs/components/concurrency/semaphore/semaphore_factory_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback.

The returned proxy implements both `ISemaphoreFactoryResolver` and `ISemaphoreFactory`:

- `use(adapterName)` selects an adapter on the resolved `SemaphoreFactoryResolver`.
- `create(key, settings)` creates a semaphore through the resolver's default adapter.

The proxy is wired to the container during `container.init()`. Create it **before** calling `init()`; calling `use()` or `create()` before the container is initialized throws an error.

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

## Further information

For further information refer to [`eridu-tech/semaphore`](https://eridu-tech.github.io/eridu-tech-core/modules/Semaphore.html) API docs.
