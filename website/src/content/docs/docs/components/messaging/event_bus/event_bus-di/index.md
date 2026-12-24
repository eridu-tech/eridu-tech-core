---
title: "DI Integration"
description: "The ProxyEventBusResolver class provides an IEventBusResolver whose underlying resolver is resolved from a DI container."
sidebar:
    label: "DI integration"
    order: 7
tags:
    - "event-bus"
    - "di"
    - "dependency-injection"
seo:
    title: "EventBus DI Integration"
    keywords:
        - "Event-bus"
        - "DI"
        - "Dependency injection"
---

The `ProxyEventBusResolver` class provides an [`IEventBusResolver`](/docs/components/messaging/event_bus/event_bus_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/).

The proxy supports the `IEventBusResolver` operations:

- `use(adapterName)` returns a dispatcher that resolves the resolver from the container for each dispatch. This supports the resolver's configured lifetime; use scoped registrations inside `container.run()`.
- `addListener(eventNames, listener)` registers the listener as a container initialization hook. Listeners must be registered before `container.init()`; you cannot add listeners dynamically after initialization.

Create the proxy before calling `container.init()`. The resolver is initialized by the container, and listeners registered through the proxy are added during container initialization. In a multi-server deployment, register listeners during startup on each server so each server is configured to receive events.

## Initial configuration

Set up the memory and Redis adapters, then create the container and register the `EventBusResolver`. Wrap it with `ProxyEventBusResolver` and register listeners before initializing the container:

#### 1. Set up the memory event-bus adapter

```ts file=./samples/memory-event-bus-adapter.ts

```

#### 2. Set up the Redis event-bus adapter

```ts file=./samples/redis-event-bus-adapter.ts

```

#### 3. Create the dependency injection container

```ts file=./samples/container.ts

```

#### 4. Register and initialize the event-bus resolver

```ts file=./samples/event-bus-resolver-di.ts

```

## Usage

### 1. Using the default adapter

```ts file=./samples/event-bus-resolver-di-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/event-bus-resolver-di-specific-adapter.ts

```

## Further information

For further information refer to [`eridu-tech/event-bus`](https://eridu-tech.github.io/eridu-tech-core/modules/EventBus.html) API docs.
