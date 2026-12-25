---
title: "Utilities"
description: "Small, focused helpers shared across the ecosystem, such as collections, time spans, file sizes, backoff policies, and codecs."
sidebar:
    order: 0
---

Small, focused helpers shared across the ecosystem, such as collections, time spans, file sizes, backoff policies, and codecs.

Utility implementation exports are available from `eridu-tech/utilities`, while contracts and types are available from `eridu-tech/utilities/contracts`. Backoff policy contracts are available from `eridu-tech/backoff-policies/contracts`, and codec adapters use the `-adapter` entry point suffix, such as `eridu-tech/codec/base-64-codec-adapter` and `eridu-tech/codec/base-64-url-codec-adapter`.

## Contracts

The contracts and utility types in `eridu-tech/utilities/contracts` describe shared behavior across components.

- [`IPrunable`](/api/utilities/contracts/type-aliases/iprunable/) - Synchronous pruning through `removeAllExpired`.
- [`IAsyncPrunable`](/api/utilities/contracts/type-aliases/iasyncprunable/) - Asynchronous pruning through `removeAllExpired`. Adapters whose storage access is asynchronous, such as the Memory and Kysely cache, lock, semaphore and shared-lock adapters and the Kysely rate-limiter adapter, implement `IAsyncPrunable`, while synchronous adapters such as `MemoryRateLimiterAdapter` implement `IPrunable`.
- [`ProxyResolverSettings`](/api/utilities/contracts/type-aliases/proxyresolversettings/) - Settings shared by proxy resolvers through a `get` callback.

> [!NOTE]
>
> See the linked API docs for the contract type signatures and method signatures.

```ts file=./samples/prunable.ts

```
