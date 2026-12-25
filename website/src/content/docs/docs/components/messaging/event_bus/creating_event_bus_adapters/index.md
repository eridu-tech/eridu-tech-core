---
title: "Creating EventBus adapters"
description: "In order to create an adapter you need to implement the IEventBusAdapter contract."
sidebar:
    label: "Creating adapters"
    order: 4
tags:
    - "event-bus"
    - "creating-adapters"
seo:
    keywords:
        - "Event-bus"
        - "Creating adapters"
---

## Implementing your custom IEventBusAdapter

In order to create an adapter you need to implement the [`IEventBusAdapter`](/api/event-bus/contracts/type-aliases/ieventbusadapter/) contract.

## Testing your custom IEventBusAdapter

We provide a complete test suite to verify your event-bus adapter implementation. Simply use the [`eventBusAdapterTestSuite`](/api/event-bus/test-utilities/functions/eventbusadaptertestsuite/) function:

The suite provides preconfigured Vitest test cases with common edge
case coverage and standardized event-bus adapter contract conformance
testing.

Usage example:

```ts file=./samples/event-bus-adapter-test-suite.ts

```

Adapters that propagate execution context can also verify serialization and restoration with the `eventBusAdapterExecutionContextTestSuite` function. Pass the adapter's `executionContext` and `serde`; the suite checks that serializable entries reach listeners and non-serializable entries are not propagated:

```ts file=./samples/event-bus-adapter-execution-context-test-suite.ts

```

## Implementing your custom IEventBus class

In some cases, you may need to implement a custom [`EventBus`](/api/event-bus/core/) class to optimize performance for your specific technology stack. You can then directly implement the [`IEventBus`](/api/event-bus/contracts/type-aliases/ieventbus/) contract.

## Testing your custom IEventBus class

We provide a complete test suite to verify your custom event-bus class implementation. Simply use the [`eventBusTestSuite`](/api/event-bus/test-utilities/functions/eventbustestsuite/) function:

The suite provides preconfigured Vitest test cases with common edge
case coverage and standardized event-bus contract conformance testing.

Usage example:

```ts file=./samples/event-bus-test-suite.ts

```

## Further information

For further information refer to [`eridu-tech/event-bus`](/api/event-bus/core/) API docs.
