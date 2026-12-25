---
title: "Creating RateLimiter adapters"
description: "In order to create an adapter you need to implement the IRateLimiterAdapter contract."
sidebar:
    label: "Creating adapters"
    order: 5
tags:
    - "ratelimiter"
    - "creating-adapters"
seo:
    keywords:
        - "RateLimiter"
        - "Creating adapters"
---

## Implementing your custom IRateLimiterAdapter

In order to create an adapter you need to implement the [`IRateLimiterAdapter`](/api/rate-limiter/contracts/type-aliases/iratelimiteradapter/) contract.

Every adapter owns its own persistence. There is no storage-adapter plug-in point: an adapter that needs external storage creates its schema in `init()` and removes it in `deInit()`, and applies the `backoffPolicy` and `rateLimiterPolicy` settings internally.

> [!NOTE]
>
> See the [`IRateLimiterAdapter`](/api/rate-limiter/contracts/type-aliases/iratelimiteradapter/) API docs for the contract type signature and method signatures.

The contract covers reading and updating state, resetting a key, and removing entries by prefix. `removeByPrefix` removes every entry whose key starts with the literal `prefix`; an empty prefix removes every entry. The `withRateLimiterPrefix` plugin applies its configured prefix to `removeByPrefix` calls as well.

Adapters own their lifecycle setup too: implement the initizable and deinitizable contracts to create and remove storage, and `IPrunable` (synchronous) or `IAsyncPrunable` (asynchronous) to prune expired entries. These contracts are exported from `eridu-tech/utilities/contracts`.

> [!NOTE]
>
> See the [`IInitizable`](/api/utilities/contracts/type-aliases/iinitizable/), [`IAsyncInitizable`](/api/utilities/contracts/type-aliases/iasyncinitizable/), [`IDeinitizable`](/api/utilities/contracts/type-aliases/ideinitizable/), [`IAsyncDeinitizable`](/api/utilities/contracts/type-aliases/iasyncdeinitizable/), [`IPrunable`](/api/utilities/contracts/type-aliases/iprunable/), and [`IAsyncPrunable`](/api/utilities/contracts/type-aliases/iasyncprunable/) API docs for their type signatures.

## Implementing your custom rate-limiter factory class

In some cases, you may need to implement a custom [`RateLimiterFactory`](/api/rate-limiter/core/classes/ratelimiterfactory/) class to optimize performance for your specific technology stack. You can then directly implement the [`IRateLimiterFactory`](/api/rate-limiter/contracts/type-aliases/iratelimiterfactory/) contract. A custom factory must implement both `create` and `clear`; the built-in `RateLimiterFactory.clear()` delegates to `adapter.removeByPrefix("")`.

> [!NOTE]
>
> See the [`IRateLimiterFactory`](/api/rate-limiter/contracts/type-aliases/iratelimiterfactory/) API docs for the contract type signature and method signatures.

## Further information

For further information refer to [`eridu-tech/rate-limiter`](/api/rate-limiter/core/) API docs.
