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

## Testing your custom ISemaphoreAdapter

We provide a complete test suite to test your semaphore adapter implementation. Simply use the [`semaphoreAdapterTestSuite`](/api/semaphore/test-utilities/functions/semaphoreadaptertestsuite/) function:

The suite provides preconfigured Vitest test cases with common edge
case coverage and standardized semaphore adapter contract conformance
testing.

Usage example:

```ts file=./samples/semaphore-adapter-test-suite.ts

```

## Implementing your custom ISemaphoreFactory class

In some cases, you may need to implement a custom [`SemaphoreFactory`](/api/semaphore/classes/semaphorefactory/) class to optimize performance for your specific technology stack. You can then directly implement the [`ISemaphoreFactory`](/api/semaphore/contracts/type-aliases/isemaphorefactory/) contract.

## Testing your custom ISemaphoreFactory class

We provide a complete test suite to verify your custom event-bus class implementation. Simply use the [`semaphoreFactoryTestSuite`](/api/semaphore/test-utilities/functions/semaphorefactorytestsuite/) function:

The suite provides preconfigured Vitest test cases with common edge
case coverage and standardized semaphore factory contract conformance
testing.

Usage example:

```ts file=./samples/semaphore-factory-test-suite.ts

```

## Further information

For further information refer to [`eridu-tech/semaphore`](/api/semaphore/) API docs.
