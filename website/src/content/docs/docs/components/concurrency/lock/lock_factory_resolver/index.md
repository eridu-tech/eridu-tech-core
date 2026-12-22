---
title: "LockFactoryResolver"
description: "The LockFactoryResolver class provides a flexible way to configure and switch between different lock adapters at runtime."
sidebar:
    label: "Resolver classes"
    order: 2
tags:
    - "lock"
    - "resolver"
seo:
    keywords:
        - "Lock"
        - "Resolver"
---

The `LockFactoryResolver` class provides a flexible way to configure and switch between different lock adapters at runtime.

## Initial configuration

To begin using the `ILockFactoryResolver`, you will need to register all required adapters during initialization.

```ts file=./samples/lock-factory-resolver-initial-config.ts

```

## Usage

### 1. Using the default adapter

```ts file=./samples/lock-factory-resolver-default-adapter.ts

```

> [!CAUTION]
>
> Note that if you dont set a default adapter, an error will be thrown.

### 2. Specifying an adapter explicitly

```ts file=./samples/lock-factory-resolver-specific-adapter.ts

```

> [!CAUTION]
>
> Note that if you specify a non-existent adapter, an error will be thrown.

## Further information

For further information refer to [`eridu-tech/lock`](https://eridu-tech.github.io/eridu-tech-core/modules/Lock.html) API docs.
