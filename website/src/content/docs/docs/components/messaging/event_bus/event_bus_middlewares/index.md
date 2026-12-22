---
title: "EventBus middlewares"
description: "EventBus middlewares let you dispatch events around a wrapped function without coupling the function itself to the event bus. Each factory takes an IEve..."
sidebar:
    label: "Middlewares"
    order: 5
tags:
    - "eventbus"
    - "middlewares"
    - "aop"
seo:
    keywords:
        - "EventBus"
        - "Middlewares"
        - "AOP"
---

EventBus middlewares let you dispatch events around a wrapped function without coupling the function itself to the event bus. Each factory takes an `IEventBusResolver` and returns a middleware configured with an event `type` and a `payload` invocable. The payload is resolved from the wrapped function's arguments (and, where applicable, its return value or caught error) and dispatched on the selected event bus, while the wrapped function's result (or thrown error) passes through unchanged. If the payload resolves to `null` (i.e. it doesn't return a value), no event is dispatched.

## Initial configuration

To begin using the EventBus middlewares, create and configure an `EventBusResolver`:

```ts file=./samples/event-bus.ts

```

## withDispatchBeforeFactory middleware {#with_dispatch_before_factory_middleware}

The before-dispatch middleware emits an event **before** the wrapped function is invoked. When the wrapped function is called, the middleware resolves the event payload from the function's arguments, dispatches the configured event, and then invokes the wrapped function and returns its result. If the payload resolves to `null`, no event is dispatched and the wrapped function is invoked directly.

This is useful for emitting lifecycle events such as "about to create a user" or for tracing and auditing when a function starts.

### Usage

```ts file=./samples/with-dispatch-before.ts

```

Use `withDispatchBefore()` to dispatch through the resolver's default adapter (`memory` in this example), or `withDispatchBefore.use("redis")({ ... })` to select a specific adapter.

> [!NOTE]
>
> Here is a complete list of settings for the [`withDispatchBefore`](https://eridu-tech.github.io/eridu-tech-core/types/EventBus.WithDispatchBeforeSettings.html) function.

### Settings

| Option    | Type                                                                                                   | Description                                                                                                             |
| --------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `type`    | `TEventName`                                                                                           | The event name to dispatch when the wrapped function is invoked                                                         |
| `payload` | `Invocable<[settings: WithDispatchBeforePayloadSettings<TParameters>], TEventMap[TEventName] \| void>` | An invocable that produces the event payload from the wrapped function's arguments. Returning `null` skips the dispatch |

## withDispatchAfterFactory middleware {#with_dispatch_after_factory_middleware}

The after-dispatch middleware emits an event **after** the wrapped function resolves. When the wrapped function completes, the middleware resolves the event payload from the function's arguments and its return value, dispatches the configured event, and then returns the wrapped function's result unchanged. If the payload resolves to `null`, no event is dispatched and the wrapped function's result is returned unchanged.

This is useful for emitting completion events such as "user created" or for recording the outcome of a function.

### Usage

```ts file=./samples/with-dispatch-after.ts

```

Use `withDispatchAfter()` to dispatch through the resolver's default adapter (`memory` in this example), or `withDispatchAfter.use("redis")({ ... })` to select a specific adapter.

> [!NOTE]
>
> Here is a complete list of settings for the [`withDispatchAfter`](https://eridu-tech.github.io/eridu-tech-core/types/EventBus.WithDispatchAfterSettings.html) function.

### Settings

| Option    | Type                                                                                                           | Description                                                                                                                                  |
| --------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`    | `TEventName`                                                                                                   | The event name to dispatch after the wrapped function resolves                                                                               |
| `payload` | `Invocable<[settings: WithDispatchAfterPayloadSettings<TParameters, TReturn>], TEventMap[TEventName] \| void>` | An invocable that produces the event payload from the wrapped function's arguments and its return value. Returning `null` skips the dispatch |

## withDispatchOnErrorFactory middleware {#with_dispatch_on_error_factory_middleware}

The on-error middleware emits an event when the wrapped function **throws**. When the wrapped function fails, the middleware resolves the event payload from the function's arguments and the caught error, dispatches the configured event, and then re-throws the original error so the failure still propagates to the caller. If the payload resolves to `null`, no event is dispatched and the original error is re-thrown as-is.

This is useful for emitting failure events such as "user creation failed" or for feeding an error-monitoring pipeline without swallowing the exception.

### Usage

```ts file=./samples/with-dispatch-on-error.ts

```

Use `withDispatchOnError()` to dispatch through the resolver's default adapter (`memory` in this example), or `withDispatchOnError.use("redis")({ ... })` to select a specific adapter.

> [!NOTE]
>
> Here is a complete list of settings for the [`withDispatchOnError`](https://eridu-tech.github.io/eridu-tech-core/types/EventBus.WithDispatchOnErrorSettings.html) function.

### Settings

| Option    | Type                                                                                                    | Description                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`    | `TEventName`                                                                                            | The event name to dispatch when the wrapped function throws                                                                                  |
| `payload` | `Invocable<[settings: WithDispatchOnErrorPayloadSettings<TParameters>], TEventMap[TEventName] \| void>` | An invocable that produces the event payload from the wrapped function's arguments and the caught error. Returning `null` skips the dispatch |

## withHttpEventBusError middleware {#with_http_event_bus_error_middleware}

The `withHttpEventBusError` middleware converts every event bus error thrown by the wrapped endpoint or downstream middleware into an `HttpError`, so the request fails with a meaningful status code instead of a generic `500`. Errors that are not event bus errors are rethrown untouched, and the original error is preserved as the `cause`.

### Usage

```ts file=./samples/with-http-event-bus-error.ts

```

### Status codes

| Errors                                                                                                     | Status |
| ---------------------------------------------------------------------------------------------------------- | ------ |
| `UnableToDispatchEventBusError`, `UnableToAddListenerEventBusError`, `UnableToRemoveListenerEventBusError` | `503`  |

Every event bus error is thrown when the underlying adapter fails, so they all map to `503` and the same request can be retried later. The original error is preserved as the `cause`, and no identifiers are exposed in the response body.

## Further information

For further information refer to [`eridu-tech/event-bus`](https://eridu-tech.github.io/eridu-tech-core/modules/EventBus.html) API docs.
