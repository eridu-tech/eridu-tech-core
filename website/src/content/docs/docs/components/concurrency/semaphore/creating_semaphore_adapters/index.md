---
title: "Creating Semaphore adapters"
description: "In order to create an adapter you need to implement the ISemaphoreAdapter contract."
sidebar:
    label: "Creating adapters"
    order: 4
tags:
    - "semaphore"
    - "creating-adapters"
seo:
    keywords:
        - "Semaphore"
        - "Creating adapters"
---

## Implementing your custom ISemaphoreAdapter

In order to create an adapter you need to implement the [`ISemaphoreAdapter`](/api/semaphore/contracts/type-aliases/isemaphoreadapter/) contract.

The contract includes `removeByPrefix`, which must remove every entry whose key starts with the literal `prefix`; an empty prefix must remove every entry. If your adapter supports asynchronous cleanup of expired entries, also implement `IAsyncPrunable` from `eridu-tech/utilities/contracts`.

> [!NOTE]
>
> See the [`ISemaphoreAdapter`](/api/semaphore/contracts/type-aliases/isemaphoreadapter/) and [`IAsyncPrunable`](/api/utilities/contracts/type-aliases/iasyncprunable/) API docs for the contract type signatures and method signatures.

## Testing your custom ISemaphoreAdapter

We provide a complete test suite to test your semaphore adapter implementation. Simply use the [`semaphoreAdapterTestSuite`](/api/semaphore/test-utilities/functions/semaphoreadaptertestsuite/) function:

The suite provides preconfigured Vitest test cases with common edge
case coverage and standardized semaphore adapter contract conformance
testing. It also covers `removeByPrefix`, including prefix matching and the empty prefix.

Usage example:

```ts file=./samples/semaphore-adapter-test-suite.ts

```

## Implementing your custom ISemaphoreFactory class

In some cases, you may need to implement a custom [`SemaphoreFactory`](/api/semaphore/core/classes/semaphorefactory/) class to optimize performance for your specific technology stack. You can then directly implement the [`ISemaphoreFactory`](/api/semaphore/contracts/type-aliases/isemaphorefactory/) contract.

The `ISemaphoreFactory` contract also requires `clear`, which removes every entry managed by the factory's adapter.

> [!NOTE]
>
> See the [`ISemaphoreFactory`](/api/semaphore/contracts/type-aliases/isemaphorefactory/) API docs for the contract type signature and method signatures.

## Testing your custom ISemaphoreFactory class

We provide a complete test suite to verify your custom event-bus class implementation. Simply use the [`semaphoreFactoryTestSuite`](/api/semaphore/test-utilities/functions/semaphorefactorytestsuite/) function:

The suite provides preconfigured Vitest test cases with common edge
case coverage and standardized semaphore factory contract conformance
testing. It also covers `runStream`, including acquisition timing, early cancellation and error cleanup.

Usage example:

```ts file=./samples/semaphore-factory-test-suite.ts

```

## Further information

For further information refer to [`eridu-tech/semaphore`](/api/semaphore/core/) API docs.
