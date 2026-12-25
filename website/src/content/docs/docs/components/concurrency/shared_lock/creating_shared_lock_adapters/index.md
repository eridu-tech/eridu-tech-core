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

In order to create an adapter you need to implement the [`ISharedLockAdapter`](/api/shared-lock/contracts/type-aliases/isharedlockadapter/) contract.

The contract requires `removeByPrefix`, which removes every entry whose key starts with the literal `prefix`; an empty prefix removes every entry.

> [!NOTE]
>
> See the [`ISharedLockAdapter`](/api/shared-lock/contracts/type-aliases/isharedlockadapter/) API docs for the contract type signature and method signatures.

## Testing your custom ISharedLockAdapter

We provide a complete test suite to test your shared-lock adapter implementation. Simply use the [`sharedLockAdapterTestSuite`](/api/shared-lock/test-utilities/functions/sharedlockadaptertestsuite/) function:

The suite provides preconfigured Vitest test cases with common edge
case coverage and standardized shared-lock adapter contract conformance
testing, including `removeByPrefix`.

Usage example:

```ts file=./samples/shared-lock-adapter-test-suite.ts

```

## Implementing your custom ISharedLockFactory class

In some cases, you may need to implement a custom [`SharedLockFactory`](/api/shared-lock/core/classes/sharedlockfactory/) class to optimize performance for your specific technology stack. You can then directly implement the [`ISharedLockFactory`](/api/shared-lock/contracts/type-aliases/isharedlockfactory/) contract.

The contract requires `clear`, which removes every entry managed by the factory's adapter.

> [!NOTE]
>
> See the [`ISharedLockFactory`](/api/shared-lock/contracts/type-aliases/isharedlockfactory/) API docs for the contract type signature and method signatures.

## Testing your custom ISharedLockFactory class

We provide a complete test suite to verify your custom shared-lock factory class implementation. Simply use the [`sharedLockFactoryTestSuite`](/api/shared-lock/test-utilities/functions/sharedlockfactorytestsuite/) function:

The suite provides preconfigured Vitest test cases with common edge
case coverage and standardized shared-lock factory contract conformance
testing, including `clear`.

Usage example:

```ts file=./samples/shared-lock-factory-test-suite.ts

```

## Further information

For further information refer to [`eridu-tech/shared-lock`](/api/shared-lock/core/) API docs.
