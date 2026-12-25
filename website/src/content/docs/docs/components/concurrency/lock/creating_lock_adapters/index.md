---
title: "Creating Lock adapters"
description: "In order to create an adapter you need to implement the ILockAdapter contract."
sidebar:
    label: "Creating adapters"
    order: 4
tags:
    - "lock"
    - "creating-adapters"
seo:
    keywords:
        - "Lock"
        - "Creating adapters"
---

## Implementing your custom ILockAdapter

In order to create an adapter you need to implement the [`ILockAdapter`](/api/lock/contracts/type-aliases/ilockadapter/) contract. Besides the lock operations, the contract requires `removeByPrefix`, which removes every entry whose key starts with the literal `prefix`; an empty prefix removes every entry.

> [!NOTE]
>
> See the [`ILockAdapter`](/api/lock/contracts/type-aliases/ilockadapter/) API docs for the contract type signature and method signatures.

## Testing your custom ILockAdapter

We provide a complete test suite to test your lock adapter implementation. Simply use the [`lockAdapterTestSuite`](/api/lock/test-utilities/functions/lockadaptertestsuite/) function:

The suite provides preconfigured Vitest test cases with common edge
case coverage and standardized lock adapter contract conformance
testing, including `removeByPrefix`.

Usage example:

```ts file=./samples/lock-adapter-test-suite.ts

```

## Implementing your custom ILockFactory class

In some cases, you may need to implement a custom [`LockFactory`](/api/lock/core/classes/lockfactory/) class to optimize performance for your specific technology stack. You can then directly implement the [`ILockFactory`](/api/lock/contracts/type-aliases/ilockfactory/) contract. `clear` removes every entry managed by the factory's adapter.

> [!NOTE]
>
> See the [`ILockFactory`](/api/lock/contracts/type-aliases/ilockfactory/) API docs for the contract type signature and method signatures.

## Testing your custom ILockFactory class

We provide a complete test suite to verify your custom lock factory class implementation. Simply use the [`lockFactoryTestSuite`](/api/lock/test-utilities/functions/lockfactorytestsuite/) function:

The suite provides preconfigured Vitest test cases with common edge
case coverage and standardized lock factory contract conformance
testing.

Usage example:

```ts file=./samples/lock-factory-test-suite.ts

```

## Further information

For further information refer to [`eridu-tech/lock`](/api/lock/core/) API docs.
