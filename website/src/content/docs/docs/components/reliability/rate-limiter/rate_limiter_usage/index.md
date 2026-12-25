---
title: "RateLimiter usage"
description: "The eridu-tech/rate-limiter component provides a way for managing rate-limiter independent of underlying platform or storage."
sidebar:
    label: "Usage"
    order: 1
tags:
    - "ratelimiter"
    - "usage"
seo:
    keywords:
        - "RateLimiter"
        - "Usage"
---

The `eridu-tech/rate-limiter` component provides a way for managing rate-limiter independent of underlying platform or storage.

## Initial configuration

To begin using the `RateLimiterFactory` class, you'll need to create and configure an instance:

```ts file=./samples/rate-limiter-factory-initial-config.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`RateLimiterFactory`](/api/rate-limiter/type-aliases/ratelimiterfactorysettingsbase/) class.

## RateLimiter basics

### Creating a rate-limiter

```ts file=./samples/rate-limiter-create.ts

```

### Using the rate-limiter

```ts file=./samples/rate-limiter-run-or-fail.ts

```

> [!NOTE]
>
> Note the method throws an error when the rate-limiter is blocked.

> [!NOTE]
>
> You can provide synchronous or asynchronous [`Invocable<[], TValue | Promise<TValue>>`](/docs/components/utilities/invocable/) as values for the `runOrFail` method.

### Applying rate-limiter on only erros

The rate-limiter defaults to counting all attempts. You can optionally configure it to track only failed requests.

```ts file=./samples/rate-limiter-only-error.ts

```

### Applying rate-limiter on certiain errors

```ts file=./samples/rate-limiter-error-policy.ts

```

### Reseting the rate-limiter

You can reset rate-limiter state to the allowed state manually.

```ts file=./samples/rate-limiter-reset.ts

```

### Clearing all rate-limiters

`RateLimiterFactory.clear()` removes every rate-limiter entry managed by its adapter:

```ts file=./samples/rate-limiter-clear.ts

```

`clear()` delegates to the adapter's `removeByPrefix("")`, so every key becomes fresh.

### Checking rate-limiter state

You can get the rate-limiter state by using the `getState` method, it returns [`RateLimiterState`](/api/rate-limiter/contracts/type-aliases/ratelimiterstate/).

```ts file=./samples/rate-limiter-get-state.ts

```

### RateLimiter instance variables

The `RateLimiter` class exposes instance variables such as:

```ts file=./samples/rate-limiter-instance-variables.ts

```

## Patterns

### Serialization and deserialization of rate-limiters

rate-limiters can be serialized, allowing them to be transmitted over the network to another server and later deserialized for reuse.
This means you can, for example, acquire the rate-limiter on the main server, transfer it to a queue worker server, and release it there.
In order to serialize or deserialize a rate-limiter you need pass an object that implements [`ISerderRegister`](/docs/components/foundation/serde/) contract like the [`Serde`](/docs/components/foundation/serde/) class to `RateLimiterFactory`.

Manually serializing and deserializing the rate-limiter:

```ts file=./samples/rate-limiter-manual-serialization.ts

```

> [!CAUTION]
>
> When serializing or deserializing a rate-limiter, you must use the same `Serde` instances that were provided to the `RateLimiterFactory`. This is required because the `RateLimiterFactory` injects custom serialization logic for `IRateLimiter` instance into `Serde` instances.

> [!NOTE]
>
> Note you only need manuall serialization and deserialization when integrating with external libraries.

As long you pass the same `Serde` instances with all other components you dont need to serialize and deserialize the rate-limiter manually.

```ts file=./samples/rate-limiter-event-bus-serialization.ts

```

### Separating rate-limiter creation from usage

The library includes 2 additional contracts:

- [`IRateLimiter`](/api/rate-limiter/contracts/type-aliases/iratelimiter/) - Allows only for manipulating of the rate-limiter.

- [`IRateLimiterFactory`](/api/rate-limiter/contracts/type-aliases/iratelimiterfactory/) - Allows only for creation and clearing of rate-limiters.

## Further information

For further information refer to [`eridu-tech/rate-limiter`](/api/rate-limiter/) API docs.
