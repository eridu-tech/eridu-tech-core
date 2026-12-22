---
title: "SharedLockFactoryResolver"
description: "The SharedLockFactoryResolver class provides a flexible way to configure and switch between different shared-lock adapters at runtime."
sidebar:
    label: "Resolver classes"
    order: 2
tags:
    - "sharedlock"
    - "resolvers"
seo:
    keywords:
        - "SharedLock"
        - "Resolvers"
---

The `SharedLockFactoryResolver` class provides a flexible way to configure and switch between different shared-lock adapters at runtime.

## Initial configuration

To begin using the `ISharedLockFactoryResolver`, you will need to register all required adapters during initialization.

```ts file=./samples/shared-lock-factory-resolver-initial-config.ts

```

## Usage

### 1. Using the default adapter

```ts file=./samples/shared-lock-factory-resolver-default-adapter.ts

```

> [!CAUTION]
>
> Note that if you dont set a default adapter, an error will be thrown.

### 2. Specifying an adapter explicitly

```ts file=./samples/shared-lock-factory-resolver-specific-adapter.ts

```

> [!CAUTION]
>
> Note that if you specify a non-existent adapter, an error will be thrown.

## Further information

For further information refer to [`eridu-tech/shared-lock`](https://eridu-tech.github.io/eridu-tech-core/modules/SharedLock.html) API docs.
