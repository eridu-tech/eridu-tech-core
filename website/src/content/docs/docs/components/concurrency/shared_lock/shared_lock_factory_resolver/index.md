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

[`ISharedLockFactoryResolver`](/api/shared-lock/contracts/type-aliases/isharedlockfactoryresolver/) extends `ISharedLockFactory`, so the resolver can also be used directly as a factory.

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

### 3. Calling factory methods directly

`create` and `clear` are part of `ISharedLockFactoryResolver` and delegate to `use()`, so they use the default adapter:

> [!NOTE]
>
> See the [`ISharedLockFactoryResolver`](/api/shared-lock/contracts/type-aliases/isharedlockfactoryresolver/) and [`ISharedLockFactory`](/api/shared-lock/contracts/type-aliases/isharedlockfactory/) API docs for the complete method signatures.

```ts file=./samples/shared-lock-factory-resolver-direct-factory.ts

```

`clear()` removes every shared-lock entry managed by the default adapter. `ProxySharedLockFactoryResolver` implements `ISharedLockFactoryResolver`, resolving the underlying resolver through its `get` callback on each operation.

## Further information

For further information refer to [`eridu-tech/shared-lock`](/api/shared-lock/core/) API docs.
