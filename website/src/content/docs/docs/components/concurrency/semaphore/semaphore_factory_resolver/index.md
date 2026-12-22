---
title: "SemaphoreFactoryResolver"
description: "The SemaphoreFactoryResolver class provides a flexible way to configure and switch between different semaphore adapters at runtime."
sidebar:
    label: "Resolver classes"
    order: 2
tags:
    - "semaphore"
    - "resolvers"
seo:
    keywords:
        - "Semaphore"
        - "Resolvers"
---

The `SemaphoreFactoryResolver` class provides a flexible way to configure and switch between different semaphore adapters at runtime.

## Initial configuration

To begin using the `ISemaphoreFactoryResolver`, you will need to register all required adapters during initialization.

```ts file=./samples/semaphore-factory-resolver-initial-config.ts

```

## Usage

### 1. Using the default adapter

```ts file=./samples/semaphore-factory-resolver-default-adapter.ts

```

> [!CAUTION]
>
> Note that if you dont set a default adapter, an error will be thrown.

### 2. Specifying an adapter explicitly

```ts file=./samples/semaphore-factory-resolver-specific-adapter.ts

```

> [!CAUTION]
>
> Note that if you specify a non-existent adapter, an error will be thrown.

## Further information

For further information refer to [`eridu-tech/semaphore`](https://eridu-tech.github.io/eridu-tech-core/modules/Semaphore.html) API docs.
