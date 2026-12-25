---
title: "Semaphore usage"
description: "The eridu-tech/semaphore component provides a way for managing semaphores independent of underlying platform or storage."
sidebar:
    label: "Usage"
    order: 1
tags:
    - "semaphore"
    - "usage"
seo:
    keywords:
        - "Semaphore"
        - "Usage"
---

The `eridu-tech/semaphore` component provides a way for managing semaphores independent of underlying platform or storage.

## Initial configuration

To begin using the `SemaphoreFactory` class, you'll need to create and configure an instance:

```ts file=./samples/semaphore-factory-initial-config.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`SemaphoreFactory`](/api/semaphore/type-aliases/semaphorefactorysettingsbase/) class.

## Semaphore basics

### Creating a semaphore

```ts file=./samples/semaphore-create.ts

```

### Acquiring and releasing the semaphore

```ts file=./samples/semaphore-acquire.ts

```

Alternatively you could write it as follows:

```ts file=./samples/semaphore-acquire-or-fail.ts

```

> [!CAUTION]
>
> You need always to wrap the concurrent section with `try-finally` so the semaphore get released when error occurs.

### Semaphore with custom TTL

You can provide a custom TTL for the semaphore.

```ts file=./samples/semaphore-custom-ttl.ts

```

### Checking semaphore state

You can get the semaphore state by using the `getState` method, it returns [`ISemaphoreState`](/api/semaphore/contracts/type-aliases/isemaphorestate/).

```ts file=./samples/semaphore-get-state.ts

```

### Clearing semaphores

You can remove every semaphore entry managed by the factory's adapter with the `clear` method:

```ts file=./samples/semaphore-clear.ts

```

> [!NOTE]
>
> `clear` calls the adapter's `removeByPrefix("")`. For selective removal, use the adapter's `removeByPrefix(prefix)` method (see [Configuring adapters](/docs/components/concurrency/semaphore/configuring_semaphore_adapters/#removing-semaphores-by-prefix)).

## Patterns

### Refreshing semaphores

The semaphore can be refreshed by the current owner before it expires. This is particularly useful for long-running tasks,
instead of setting an excessively long TTL initially, you can start with a shorter one and use the `refresh` method to set the TTL of the semaphore:

```ts file=./samples/semaphore-refresh.ts

```

> [!WARNING]
>
> Note: A semaphore must have an expiration (a `ttl` value) to be refreshed. You cannot refresh a semaphore that was created without an expiration (with `ttl: null`)
>
> ```ts file=./samples/semaphore-non-refreshable.ts
>
> ```

### Additional methods

The `releaseOrFail` method is the same `release` method but it throws an error when not enable to release the semaphore:

```ts file=./samples/semaphore-release-or-fail.ts

```

You can force release all the semaphore slots:

```ts file=./samples/semaphore-force-release-all.ts

```

The `refreshOrFail` method is the same `refresh` method but it throws an error when not enable to refresh the semaphore:

```ts file=./samples/semaphore-refresh-or-fail.ts

```

The `runOrFail` method automatically manages semaphore acquisition and release around function execution.
It calls `acquireOrFail` before invoking the function and calls `release` in a finally block, ensuring the semaphore is always freed, even if an error occurs during execution.

```ts file=./samples/semaphore-run-or-fail.ts

```

> [!NOTE]
>
> Note the method throws an error when the semaphore cannot be acquired.

> [!NOTE]
>
> You can provide synchronous or asynchronous [`Invocable<[], TValue | Promise<TValue>>`](/docs/components/utilities/invocable/) as values for the `runOrFail` method.

The `runStream` method keeps a semaphore slot acquired for the whole lifetime of a stream.
It takes an `AsyncIterable` and returns a `ReadableStream` that calls `acquireOrFail` when the stream is first read and calls `release` exactly once when the stream finishes, whether it is drained, the consumer stops early (`break`, `reader.cancel()` or `iterator.return()`) or the stream throws.

```ts file=./samples/semaphore-run-stream.ts

```

> [!NOTE]
>
> The returned `ReadableStream` can be read with `getReader()`, handed to a web `Response`, or iterated with `for await … of`.

> [!NOTE]
>
> The slot is not acquired until the stream is read, so creating the stream does not take a slot yet.

> [!NOTE]
>
> The stream errors before yielding any value when the semaphore cannot be acquired (`LimitReachedSemaphoreError` or `UnableToAcquireSemaphoreError`), and no release is attempted because nothing was acquired.

> [!NOTE]
>
> The release is awaited, so the slot is not returned until stream teardown has finished. `runStream` is part of [`ISemaphore`](/api/semaphore/contracts/type-aliases/isemaphore/), implemented by both `Semaphore` and `ProxySemaphore`.

### Semaphore instance variables

The `Semaphore` class exposes instance variables such as:

```ts file=./samples/semaphore-instance-variables.ts

```

### Semaphore slot id

By default the slot id is autogenerated but it can also manually defined.

```ts file=./samples/semaphore-slot-id.ts

```

> [!NOTE]
>
> Manually defining slot id is primarily useful for debugging or implementing manual resource controll by the end user.

> [!WARNING]
>
> In most cases, setting a slot id is unnecessary.

### Retrying acquiring semaphore by attempts

To retry acquiring semaphore you can use the [`retry`](/docs/components/reliability/resilience/#retry) middleware.

Retrying acquiring semaphore with `acquireOrFail` method:

```ts file=./samples/semaphore-retry-acquire-or-fail.ts

```

Retrying acquiring semaphore with `acquire` method:

```ts file=./samples/semaphore-retry-acquire.ts

```

Retrying acquiring semaphore with `runOrFail` method:

```ts file=./samples/semaphore-retry-run-or-fail.ts

```

### Retrying acquiring semaphore by interval

To retry acquiring semaphore at regular intervals you can use the [`retryInterval`](/docs/components/reliability/resilience/#retry_by_interval) middleware:

Retrying acquiring semaphore with `acquireOrFail` method:

```ts file=./samples/semaphore-retry-interval-acquire-or-fail.ts

```

Retrying acquiring semaphore with `acquire` method:

```ts file=./samples/semaphore-retry-interval-acquire.ts

```

Retrying acquiring semaphore with `runOrFail` method:

```ts file=./samples/semaphore-retry-interval-run-or-fail.ts

```

> [!WARNING]
>
> Note using `retryInterval` middleware with semaphore acquiring in a HTTP request handler is discouraged because it blocks the HTTP request handler causing the handler wait until the semaphore becomes available or the timeout is reached. This will delay HTTP request handler to generate response and will make frontend app slow because of HTTP request handler.

### Serialization and deserialization of semaphore

Semaphores can be serialized, allowing them to be transmitted over the network to another server and later deserialized for reuse.
This means you can, for example, acquire the semaphore on the main server, transfer it to a queue worker server, and release it there.
In order to serialize or deserialize a semaphore you need pass an object that implements [`ISerderRegister`](/docs/components/foundation/serde/) contract like the [`Serde`](/docs/components/foundation/serde/) class to `SemaphoreFactory`.

Manually serializing and deserializing the semaphore:

```ts file=./samples/semaphore-manual-serialization.ts

```

> [!CAUTION]
>
> When serializing or deserializing a semaphore, you must use the same `Serde` instances that were provided to the `SemaphoreFactory`. This is required because the `SemaphoreFactory` injects custom serialization logic for `ISemaphore` instance into `Serde` instances.

> [!NOTE]
>
> Note you only need manuall serialization and deserialization when integrating with external libraries.

As long you pass the same `Serde` instances with all other components you dont need to serialize and deserialize the semaphore manually.

```ts file=./samples/semaphore-event-bus-serialization.ts

```

### Separating semaphore creation from manipulation

The library includes 2 additional contracts:

- [`ISemaphore`](/api/semaphore/contracts/type-aliases/isemaphore/) - Allows only for manipulating of the semaphore.

- [`ISemaphoreFactory`](/api/semaphore/contracts/type-aliases/isemaphorefactory/) - Allows only for creation and clearing of semaphores.

## Further information

For further information refer to [`eridu-tech/semaphore`](/api/semaphore/) API docs.
