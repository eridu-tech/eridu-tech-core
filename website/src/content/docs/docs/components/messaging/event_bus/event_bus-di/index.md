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

The [`ProxyEventBusResolver`](/api/event-bus/core/classes/proxyeventbusresolver/) class creates an [`IEventBusResolver`](/docs/components/messaging/event_bus/event_bus_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback.

## Initial configuration

### 1. Create the dependency injection container

```ts file=./samples/container.ts

```

### 2. Register the provider

[`eventBusResolverProvider`](/api/event-bus/core/functions/eventbusresolverprovider/) registers a [`EventBusResolver`](/api/event-bus/core/classes/eventbusresolver/) in the container and returns a `eventBusResolver` token. The provider registers the resolver and initializes it after container initialization.

```ts file=./samples/register-event-bus-resolver-provider.ts

```

### 3. Create the proxy

```ts file=./samples/event-bus-resolver-di.ts

```

## Usage

The examples below are minimal. For full behavior and validation rules, see the [EventBus usage guide](/docs/components/messaging/event_bus/event_bus_usage/).

### 1. Using the default adapter

```ts file=./samples/event-bus-resolver-di-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/event-bus-resolver-di-specific-adapter.ts

```

## Further information

For further information refer to [`event-bus`](/api/event-bus/) API docs.
