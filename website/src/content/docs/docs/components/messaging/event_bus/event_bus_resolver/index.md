---
title: "EventBusResolver"
description: "The EventBusResolver class creates an event bus for each configured adapter. Use it to dispatch through a default adapter or select a specific adapter a..."
sidebar:
    label: "Resolver classes"
    order: 2
tags:
    - "event-bus"
    - "resolvers"
seo:
    keywords:
        - "Event-bus"
        - "Resolvers"
---

The `EventBusResolver` class creates an event bus for each configured adapter. Use it to dispatch through a default adapter or select a specific adapter at runtime.

`EventBusResolver` implements `IEventBusResolver`, which picks `addListener` from `IEventListenable` and returns an `IEventDispatcher` from `use()`. For DI container integration, see [DI integration](/docs/components/messaging/event_bus/event_bus-di/).

> [!NOTE]
>
> See the [`EventBusResolver`](/api/event-bus/core/classes/eventbusresolver/) and [`IEventBusResolver`](/api/event-bus/contracts/type-aliases/ieventbusresolver/) API docs for their type signatures and method signatures.

## Initial configuration

Configure the named adapters in the constructor, then call `init()` before registering listeners or selecting an event bus. Initialization creates an event bus for each configured adapter.

```ts file=./samples/event-bus-resolver-initial-config.ts

```

## Usage

### Registering listeners

Register listeners during application setup. `addListener` accepts a single `EventToken` or an event-name-to-token map, and the resolver adds each listener to every configured adapter, so it can handle events regardless of which adapter is used to dispatch them.

### 1. Using the default adapter

```ts file=./samples/event-bus-resolver-default-adapter.ts

```

> [!CAUTION]
>
> If no default adapter is configured and none is specified in `use()`, an error is thrown.

### 2. Specifying an adapter explicitly

```ts file=./samples/event-bus-resolver-specific-adapter.ts

```

> [!CAUTION]
>
> If you specify an adapter that is not configured, an error is thrown. Call `init()` before `use()`; otherwise, no configured adapter is available yet.

## Further information

For further information refer to [`eridu-tech/event-bus`](/api/event-bus/core/) API docs.
