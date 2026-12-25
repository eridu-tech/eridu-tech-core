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

The `ProxyEventBusResolver` class provides an [`IEventBusResolver`](/docs/components/messaging/event_bus/event_bus_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/). It is exported from the `eridu-tech/event-bus` main entrypoint.

The proxy supports the `IEventBusResolver` operations. `use` returns an `IEventDispatcher` that resolves the resolver from the container for each dispatch. This supports the resolver's configured lifetime; use scoped registrations inside `container.run()`. `addListener` accepts a single event token or an event-name-to-token map and registers the listener as a container initialization hook. Listeners must be registered before `container.init()`; you cannot add listeners dynamically after initialization.

> [!NOTE]
>
> See the [`IEventBusResolver`](/api/event-bus/contracts/type-aliases/ieventbusresolver/) API docs for the complete list of operations and method signatures.

`get` returns the underlying resolver and is called for every dispatch and deferred listener registration. `onAfterInit` receives a listener registration function; `addListener` uses it to defer listener registration until the container has initialized.

> [!NOTE]
>
> See the [`ProxyEventBusResolverSettings`](/api/event-bus/core/type-aliases/proxyeventbusresolversettings/) API docs for the settings type signature, fields, and the [`ProxyResolverSettings`](/api/utilities/contracts/type-aliases/proxyresolversettings/) type it builds on.

Create the proxy before calling `container.init()`. The resolver is initialized by the container, and listeners registered through the proxy are added during container initialization. In a multi-server deployment, register listeners during startup on each server so each server is configured to receive events.

## Provider functions

The following provider functions register event-bus components in the container:

- [`eventBusResolverProvider`](/api/event-bus/core/functions/eventbusresolverprovider/) from `eridu-tech/event-bus` — each adapter is a DI token; registers the `eventBusResolver` token and initializes the resolver automatically after container initialization.
- `memoryEventBusProvider` from `eridu-tech/event-bus/memory-event-bus-adapter` — registers the `memoryEventBus` token; removes listeners when the container deinitializes.
- `redisEventBusProvider` from `eridu-tech/event-bus/redis-event-bus-adapter` — requires `client` and `serde` DI tokens; registers the `redisEventBus` token and unsubscribes/closes its listener connection before container deinitialization.
- `postgresEventBusProvider` from `eridu-tech/event-bus/postgres-event-bus-adapter` — requires `client` and `serde` DI tokens; registers the `postgresEventBus` token and stops listening before container deinitialization.
- `mongodbEventBusProvider` from `eridu-tech/event-bus/mongodb-event-bus-adapter` — requires `database` and `serde` DI tokens; registers the `mongodbEventBus` token, calls `init()` after container initialization, and calls `deInit()` before container deinitialization.
- `noOpEventBusProvider` from `eridu-tech/event-bus/no-op-event-bus-adapter` — registers the `noOpEventBus` token.

Adapter providers accept `enhance` (except `noOpEventBusProvider`), forward adapter-specific settings such as `collectionName`, `channelName`, and `useShardingKey`, and accept optional `executionContext` and `transactionContext` DI tokens in place of direct execution context and transaction hooks settings. The adapter providers resolve `executionContext` and `transactionContext` optionally, so those tokens can be left unregistered.

> [!NOTE]
>
> See the [`eventBusResolverProvider`](/api/event-bus/core/functions/eventbusresolverprovider/) and [`EventBusResolverProviderSettings`](/api/event-bus/core/type-aliases/eventbusresolverprovidersettings/) API docs for the function signature and settings.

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

For further information refer to [`eridu-tech/event-bus`](/api/event-bus/core/) API docs.
