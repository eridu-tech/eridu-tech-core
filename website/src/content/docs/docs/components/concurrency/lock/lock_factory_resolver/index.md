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

`ILockFactoryResolver` extends [`ILockFactory`](/api/lock/contracts/type-aliases/ilockfactory/), so a resolver can be used directly as a lock factory. Its `create()` and `clear()` methods delegate to the default adapter selected by `use()`.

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

### 3. Creating and clearing locks directly

Because the resolver extends `ILockFactory`, you can call `create` and `clear` directly on it. Both use the default adapter:

```ts file=./samples/lock-factory-resolver-create.ts

```

## Further information

For further information refer to [`eridu-tech/lock`](/api/lock/core/) API docs.
