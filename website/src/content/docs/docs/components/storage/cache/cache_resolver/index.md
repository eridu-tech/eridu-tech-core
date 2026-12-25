---
title: "CacheResolver"
description: "The CacheResolver class provides a flexible way to configure and switch between different cache adapters at runtime."
sidebar:
    label: "Resolver classes"
    order: 2
tags:
    - "cache"
    - "resolvers"
seo:
    keywords:
        - "Cache"
        - "Resolvers"
---

The `CacheResolver` class provides a flexible way to configure and switch between different cache adapters at runtime.

## Initial configuration

To begin using the `CacheResolver`, you will need to register all required adapters during initialization. `init()` creates one [`Cache`](/api/cache/core/classes/cache/) per registered adapter. The resolver also accepts the shared cache settings, which are passed to every cache it creates. Every created cache supports `cacheToken` typed keys and per-key Standard Schema validation.

> [!NOTE]
>
> See the [`CacheSettingsBase`](/api/cache/core/type-aliases/cachesettingsbase/) API docs for the settings type signature, fields, and defaults.

```ts file=./samples/cache-resolver-initial-config.ts

```

## Usage

### 1. Using the default adapter

```ts file=./samples/cache-resolver-default-adapter.ts

```

> [!CAUTION]
>
> Note that if you dont set a default adapter, an error will be thrown.

### 2. Specifying an adapter explicitly

```ts file=./samples/cache-resolver-specific-adapter.ts

```

> [!CAUTION]
>
> Note that if you specify a non-existent adapter, an error will be thrown.

### 3. Calling cache methods directly

[`ICacheResolver`](/api/cache/contracts/type-aliases/icacheresolver/) extends `ICache`, so `CacheResolver` exposes every cache method directly. These methods delegate to the default adapter:

> [!NOTE]
>
> See the [`ICacheResolver`](/api/cache/contracts/type-aliases/icacheresolver/) and [`ICache`](/api/cache/contracts/type-aliases/icache/) API docs for the complete method signatures.

```ts file=./samples/cache-resolver-direct-cache-methods.ts

```

`ProxyCacheResolver` also implements `ICacheResolver`, resolving the underlying resolver through its `get` callback on each operation.

## Further information

For further information refer to [`eridu-tech/cache`](/api/cache/core/) API docs.
