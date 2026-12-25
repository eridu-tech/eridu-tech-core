---
title: "EventBus usage"
description: "The eridu-tech/event-bus component provides a way for dispatching and listening to events independent of underlying technology."
sidebar:
    label: "Usage"
    order: 1
tags:
    - "event-bus"
    - "usage"
    - "schema"
    - "validation"
seo:
    keywords:
        - "Event-bus"
        - "Usage"
        - "Schema"
        - "Validation"
        - "eventToken"
---

The `eridu-tech/event-bus` component provides a way for dispatching and listening to events independent of underlying technology.

## Initial configuration

To begin using the `EventBus` class, you'll need to create and configure an instance:

```ts file=./samples/event-bus-initial-config.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`EventBus`](/api/event-bus/core/type-aliases/eventbussettings/) class.

## Event tokens

Events are identified by typed tokens created with `eventToken` from `eridu-tech/event-bus/contracts`. A token carries the event name, the event payload type, and an optional `schema` used for validation.

`ToEventTokenDeps` maps an event map to its token map. `addListener`, `removeListener`, and `subscribe` accept either a single event token or this token map. `InferEvents` produces the union of the payloads in a token map, each tagged with its map key as `type`. Map listeners receive `InferEvents`, while single-token listeners receive the raw event payload.

> [!NOTE]
>
> See the [`eventToken`](/api/event-bus/contracts/functions/eventtoken/), [`EventToken`](/api/event-bus/contracts/type-aliases/eventtoken/), [`EventTokenSettings`](/api/event-bus/contracts/type-aliases/eventtokensettings/), [`Events`](/api/event-bus/contracts/type-aliases/events/), [`ToEventTokenDeps`](/api/event-bus/contracts/type-aliases/toeventtokendeps/), and [`InferEvents`](/api/event-bus/contracts/type-aliases/inferevents/) API docs for their type signatures.

## Event handling basics

### Registering Listeners and Dispatching Events

Event listeners can be added to respond to specific events:

```ts file=./samples/event-bus-listeners.ts

```

### Listener management

To properly remove a listener, you must use a named function:

```ts file=./samples/event-bus-listener-management.ts

```

## Patterns

### Compile time type safety

Event tokens strictly type both dispatch payloads and listener payloads:

```ts file=./samples/event-bus-type-safety.ts hide-suppressions

```

### Runtime type safety

You can validate event data against standard-schema-compliant schemas by passing `schema` in the `eventToken` settings. This works with any library that implements the `StandardSchemaV1` specification, such as Zod, ArkType and Valibot.

When a token defines a schema, event data is validated:

- **On dispatch** — event data is validated against the token's schema before it is dispatched.
- **Before listener callbacks** — event data is validated against the token's schema before it is delivered to the listener.

If the token has no schema, the event is passed through without validation. If validation fails, a `ValidationError` is thrown. When listening through a token map, each token's schema validates its own event before the `type` map key is added.

```ts file=./samples/event-bus-runtime-validation.ts hide-suppressions

```

### Subscribe method

The subscription pattern provides automatic cleanup through an unsubscribe function:

```ts file=./samples/event-bus-subscribe.ts

```

### One-Time event handling

For listeners that should only trigger once:

```ts file=./samples/event-bus-listen-once.ts

```

You can also cancel one-time listeners before they trigger:

```ts file=./samples/event-bus-cancel-listen-once.ts

```

The `subscribeOnce` method creates a one-time listener and returns an unsubscribe function:

```ts file=./samples/event-bus-subscribe-once.ts

```

### Promise-based event handling

Wait for events using promises:

```ts file=./samples/event-bus-as-promise.ts

```

### Listening to multiple events

The `addListener`, `removeListener`, and `subscribe` methods all accept either a single `EventToken` or an event-name-to-token map, allowing you to register one listener for multiple events at once. Map listeners receive each payload tagged with its map key as `type`:

```ts file=./samples/event-bus-multi-events.ts

```

You can also use `subscribe` to get a single cleanup function that unsubscribes from all listed events at once:

```ts file=./samples/event-bus-subscribe-multi.ts

```

### Separating dispatching and listening

The library includes two additional contracts:

- [`IEventDispatcher`](/api/event-bus/contracts/type-aliases/ieventdispatcher/) - Allows only for event dispatching.

- [`IEventListenable`](/api/event-bus/contracts/type-aliases/ieventlistenable/) - Allows only for event listening.

`IEventBus` is the non-generic intersection of `IEventListenable` and `IEventDispatcher`. This separation makes it easy to visually distinguish the two contracts, making it immediately obvious that they serve different purposes.

```ts file=./samples/event-bus-contracts.ts

```

### Invocable listeners

An event listener is `Invocable` meaning you can also pass in an object (class instance or object literal) as listener:

> [!NOTE]
>
> For further information refer the [`Invocable`](/docs/components/utilities/invocable/) docs.

```ts file=./samples/event-bus-invocable-listener.ts

```

## Further information

For further information refer to [`eridu-tech/event-bus`](/api/event-bus/core/) API docs.
