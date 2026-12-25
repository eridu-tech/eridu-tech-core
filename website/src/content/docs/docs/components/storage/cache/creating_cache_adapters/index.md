---
title: "Creating cache adapters"
description: "In order to create an adapter you need to implement the ICacheAdapter contract."
sidebar:
    label: "Creating adapters"
    order: 4
tags:
    - "cache"
    - "creating-adapters"
seo:
    keywords:
        - "Cache"
        - "Creating adapters"
---

## Implementing your custom ICacheAdapter

In order to create an adapter you need to implement the [`ICacheAdapter`](/api/cache/contracts/type-aliases/icacheadapter/) contract.

The adapter receives plain string keys and absolute expiration dates (`Date | null`, where `null` means the entry never expires). `put` and `removeMany` return `Promise<void>`, and missing keys are ignored by `removeMany`.

The contract has two optional methods that can be implemented for atomic, single-step behavior:

- `getOrPut(key, valueToAdd, ttl)` — atomically returns the cached value, or stores and returns `valueToAdd` when the entry is missing or expired. `valueToAdd` is a plain value, not a loader, because `Cache` evaluates function defaults under a lock. When omitted, `Cache` falls back to `get` followed by `put`.
- `getAndRemove(key)` — atomically returns the cached value and removes it, or returns `null` when missing or expired. When omitted, `Cache` falls back to `get` followed by `removeMany` when the value is not `null`.

## Testing your custom ICacheAdapter

We provide a complete test suite to test your cache adapter implementation. Simply use the [`cacheAdapterTestSuite`](/api/cache/test-utilities/functions/cacheadaptertestsuite/) function:

The suite provides preconfigured Vitest test cases with common edge
case coverage and standardized cache adapter contract conformance
testing.

The `includeGetAndRemove` and `includeGetOrPut` settings (both default `false`) enable the test groups for the optional `getAndRemove` and `getOrPut` methods. `delayBuffer` adds extra time to TTL-related delays and defaults to `TimeSpan.fromMilliseconds(10)`.

Usage example:

```ts file=./samples/cache-adapter-test-suite.ts

```

## Implementing your custom ICache class

In some cases, you may need to implement a custom [`Cache`](/api/cache/classes/cache/) class to optimize performance for your specific technology stack. You can then directly implement the [`ICache`](/api/cache/contracts/type-aliases/icache/) contract.

## Testing your custom ICache class

We provide a complete test suite to verify your custom cache class implementation. Simply use the [`cacheTestSuite`](/api/cache/test-utilities/functions/cachetestsuite/) function:

The suite provides preconfigured Vitest test cases with common edge
case coverage and standardized cache contract conformance testing,
including `cacheToken` schema validation on reads. `delayBuffer` adds extra
time to TTL-related delays and defaults to `TimeSpan.fromMilliseconds(10)`.

Usage example:

```ts file=./samples/cache-test-suite.ts

```

## Further information

For further information refer to [`eridu-tech/cache`](/api/cache/) API docs.
