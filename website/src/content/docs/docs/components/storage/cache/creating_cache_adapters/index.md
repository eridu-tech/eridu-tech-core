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

In order to create an adapter you need to implement the [`ICacheAdapter`](https://eridu-tech.github.io/eridu-tech-core/types/Cache.ICacheAdapter.html) contract.

## Testing your custom ICacheAdapter

We provide a complete test suite to test your cache adapter implementation. Simply use the [`cacheAdapterTestSuite`](https://eridu-tech.github.io/eridu-tech-core/functions/Cache.cacheAdapterTestSuite.html) function:

The suite provides preconfigured Vitest test cases with common edge
case coverage and standardized cache adapter contract conformance
testing.

Usage example:

```ts file=./samples/cache-adapter-test-suite.ts

```

## Implementing your custom ICache class

In some cases, you may need to implement a custom [`Cache`](https://eridu-tech.github.io/eridu-tech-core/classes/Cache.Cache.html) class to optimize performance for your specific technology stack. You can then directly implement the [`ICache`](https://eridu-tech.github.io/eridu-tech-core/types/Cache.ICache.html) contract.

## Testing your custom ICache class

We provide a complete test suite to verify your custom cache class implementation. Simply use the [`cacheTestSuite`](https://eridu-tech.github.io/eridu-tech-core/functions/Cache.cacheTestSuite.html) function:

The suite provides preconfigured Vitest test cases with common edge
case coverage and standardized cache contract conformance testing.

Usage example:

```ts file=./samples/cache-test-suite.ts

```

## Further information

For further information refer to [`eridu-tech/cache`](https://eridu-tech.github.io/eridu-tech-core/modules/Cache.html) API docs.
