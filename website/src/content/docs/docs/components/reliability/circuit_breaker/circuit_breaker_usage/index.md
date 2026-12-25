---
title: "CircuitBreaker usage"
description: "The eridu-tech/circuit-breaker component provides a way for managing circuit-breaker independent of underlying platform or storage."
sidebar:
    label: "Usage"
    order: 1
tags:
    - "circuitbreaker"
    - "usage"
seo:
    keywords:
        - "CircuitBreaker"
        - "Usage"
---

The `eridu-tech/circuit-breaker` component provides a way for managing circuit-breaker independent of underlying platform or storage.

## Initial configuration

To begin using the `CircuitBreakerFactory` class, you'll need to create and configure an instance:

```ts file=./samples/circuit-breaker-initial-config.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`CircuitBreakerFactory`](/api/circuit-breaker/type-aliases/circuitbreakerfactorysettingsbase/) class.

## CircuitBreaker basics

### Creating a circuit-breaker

```ts file=./samples/circuit-breaker-create.ts

```

### Using the circuit-breaker

```ts file=./samples/circuit-breaker-run-or-fail.ts

```

> [!NOTE]
>
> Note the method throws an error when the circuit-breaker is in open state or isolated state.

> [!NOTE]
>
> You can provide synchronous or asynchronous [`Invocable<[], TValue | Promise<TValue>>`](/docs/components/utilities/invocable/) as values for the `runOrFail` method.

### Applying circuit-breaker on certiain errors

```ts file=./samples/circuit-breaker-error-policy.ts

```

### Setting circuit-breaker triggers

By default the the circuit-breaker will treat errors and slow calls as failures. You can explicitly set ths option.

The `CIRCUIT_BREAKER_TRIGGER.BOTH` will treat error and slow calls as failures.

```ts file=./samples/circuit-breaker-trigger-both.ts

```

The `CIRCUIT_BREAKER_TRIGGER.ONLY_ERROR` will treat only errors as failures.

```ts file=./samples/circuit-breaker-trigger-only-error.ts

```

The `CIRCUIT_BREAKER_TRIGGER.ONLY_SLOW_CALL` will treat slow calls as failures.

```ts file=./samples/circuit-breaker-trigger-only-slow-call.ts

```

### Setting the slow call threshold

You can set custom slow call threshold that will be used when treating slow calls as failures.

```ts file=./samples/circuit-breaker-slow-call-threshold.ts

```

### Tracking circuit-breaker metrics in the background

By default tracking is awaited, so `runOrFail` only resolves after the metric is recorded.
Set `enableAsyncTracking` to `true` to record metrics in the background instead, without blocking the wrapped function.

```ts file=./samples/circuit-breaker-enable-async-tracking.ts

```

> [!NOTE]
>
> The trade-off: the circuit-breaker may open slightly later, since a failure may not be recorded before the next call.
> Keep it disabled when you need deterministic state transitions, for example in tests.

> [!WARNING]
>
> On serverless platforms (Cloudflare Workers, Vercel Functions) background promises are cancelled after the response.
> Pass the platform's `waitUntil` to `CircuitBreakerFactory` to keep them alive.

### Reseting the circuit-breaker

You can reset circuit-breaker state to the closed state manually.

```ts file=./samples/circuit-breaker-reset.ts

```

### Isolating the circuit-breaker

You can manually hold circuit-breaker in open state until reseted.

```ts file=./samples/circuit-breaker-isolate.ts

```

### Clearing the circuit-breaker

`clear()` removes every circuit-breaker entry managed by the factory's adapter.

```ts file=./samples/circuit-breaker-clear.ts

```

> [!NOTE]
>
> To remove only entries whose key starts with a given prefix, call `removeByPrefix(prefix)` on the adapter. An empty prefix removes every entry.

### Checking circuit-breaker state

You can get the circuit-breaker state by using the `getState` method, it returns [`CircuitBreakerState`](/api/circuit-breaker/contracts/type-aliases/circuitbreakerstate/).

```ts file=./samples/circuit-breaker-get-state.ts

```

### CircuitBreaker instance variables

The `CircuitBreaker` class exposes instance variables such as:

```ts file=./samples/circuit-breaker-instance-variables.ts

```

## Patterns

### Serialization and deserialization of circuit-breakers

circuit-breakers can be serialized, allowing them to be transmitted over the network to another server and later deserialized for reuse.
This means you can, for example, acquire the circuit-breaker on the main server, transfer it to a queue worker server, and release it there.
In order to serialize or deserialize a circuit-breaker you need pass an object that implements [`ISerderRegister`](/docs/components/foundation/serde/) contract like the [`Serde`](/docs/components/foundation/serde/) class to `CircuitBreakerFactory`.

Manually serializing and deserializing the circuit-breaker:

```ts file=./samples/circuit-breaker-manual-serialization.ts

```

> [!CAUTION]
>
> When serializing or deserializing a circuit-breaker, you must use the same `Serde` instances that were provided to the `CircuitBreakerFactory`. This is required because the `CircuitBreakerFactory` injects custom serialization logic for `ICircuitBreaker` instance into `Serde` instances.

> [!NOTE]
>
> Note you only need manuall serialization and deserialization when integrating with external libraries.

As long you pass the same `Serde` instances with all other components you dont need to serialize and deserialize the circuit-breaker manually.

```ts file=./samples/circuit-breaker-event-bus-serialization.ts

```

## Further information

For further information refer to [`eridu-tech/circuit-breaker`](/api/circuit-breaker/) API docs.
