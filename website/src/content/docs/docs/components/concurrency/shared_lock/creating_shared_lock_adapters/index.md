---
title: "Creating SharedLock adapters"
description: "In order to create an adapter you need to implement the ISharedLockAdapter contract."
sidebar:
    label: "Creating adapters"
    order: 4
tags:
    - "sharedlock"
    - "creating-adapters"
seo:
    keywords:
        - "SharedLock"
        - "Creating adapters"
---

## Implementing your custom ISharedLockAdapter

In order to create an adapter you need to implement the [`ISharedLockAdapter`](https://eridu-tech.github.io/eridu-tech-core/types/SharedLock.ISharedLockAdapter.html) contract.

## Testing your custom ISharedLockAdapter

We provide a complete test suite to test your shared-lock adapter implementation. Simply use the [`sharedLockAdapterTestSuite`](https://eridu-tech.github.io/eridu-tech-core/functions/Lock.lockAdapterTestSuite.html) function:

The suite provides preconfigured Vitest test cases with common edge
case coverage and standardized shared-lock adapter contract conformance
testing.

Usage example:

```ts file=./samples/shared-lock-adapter-test-suite.ts

```

## Implementing your custom ISharedLockFactory class

In some cases, you may need to implement a custom [`SharedLockFactory`](https://eridu-tech.github.io/eridu-tech-core/classes/SharedLock.SharedLockFactory.html) class to optimize performance for your specific technology stack. You can then directly implement the [`ISharedLockFactory`](https://eridu-tech.github.io/eridu-tech-core/types/SharedLock.ISharedLockFactory.html) contract.

## Testing your custom ISharedLockFactory class

We provide a complete test suite to verify your custom event-bus class implementation. Simply use the [`sharedLockProviderTestSuite`](https://eridu-tech.github.io/eridu-tech-core/functions/SharedLock.sharedLockProviderTestSuite.html) function:

The suite provides preconfigured Vitest test cases with common edge
case coverage and standardized shared-lock factory contract conformance
testing.

Usage example:

```ts file=./samples/shared-lock-factory-test-suite.ts

```

## Further information

For further information refer to [`eridu-tech/shared-lock`](https://eridu-tech.github.io/eridu-tech-core/modules/SharedLock.html) API docs.
