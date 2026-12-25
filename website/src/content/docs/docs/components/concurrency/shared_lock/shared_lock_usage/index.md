---
title: "SharedLock usage"
description: "The eridu-tech/shared-lock component provides a way for managing shared-locks (a.k.a reader writer locks) independent of underlying platform or storage."
sidebar:
    label: "Usage"
    order: 1
tags:
    - "sharedlock"
    - "usage"
seo:
    keywords:
        - "SharedLock"
        - "Usage"
---

The `eridu-tech/shared-lock` component provides a way for managing shared-locks (a.k.a reader writer locks) independent of underlying platform or storage.

## Initial configuration

To begin using the `SharedLockFactory` class, you'll need to create and configure an instance:

```ts file=./samples/shared-lock-factory-initial-config.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`SharedLockFactory`](/api/shared-lock/core/type-aliases/sharedlockfactorysettingsbase/) class.

## SharedLock basics

### Creating a shared-lock

```ts file=./samples/shared-lock-create.ts

```

### Acquiring and releasing the shared-lock as reader

```ts file=./samples/shared-lock-acquire-reader.ts

```

Alternatively you could write it as follows:

```ts file=./samples/shared-lock-acquire-reader-or-fail.ts

```

> [!CAUTION]
>
> You need always to wrap the concurrent section with `try-finally` so the shared-lock get released when error occurs.

### Acquiring and releasing the shared-lock as writer

```ts file=./samples/shared-lock-acquire-writer.ts

```

Alternatively you could write it as follows:

```ts file=./samples/shared-lock-acquire-writer-or-fail.ts

```

> [!CAUTION]
>
> You need always to wrap the critical section with `try-finally` so the shared-lock get released when error occurs.

### SharedLock with custom TTL

You can provide a custom TTL for the shared-lock.

```ts file=./samples/shared-lock-custom-ttl.ts

```

### Checking shared-lock state

You can get the shared-lock state by using the `getState` method, it returns [`ISharedLockState`](/api/shared-lock/contracts/type-aliases/isharedlockstate/).

```ts file=./samples/shared-lock-get-state.ts

```

## Patterns

### Refreshing shared-locks

The shared-lock can be refreshed by the current owner before it expires. This is particularly useful for long-running tasks,
instead of setting an excessively long TTL initially, you can start with a shorter one and use the `refreshWriter` or `refreshReader` method to set the TTL of the shared-lock:

#### As reader

```ts file=./samples/shared-lock-refresh-reader.ts

```

#### As writer

```ts file=./samples/shared-lock-refresh-writer.ts

```

> [!WARNING]
>
> Note: A shared-lock must have an expiration (a `ttl` value) to be refreshed. You cannot refresh a shared-lock that was created without an expiration (with `ttl: null`)
>
> ```ts file=./samples/shared-lock-non-refreshable.ts
>
> ```

### Additional writer methods

The `releaseWriterOrFail` method is the same `releaseWriter` method but it throws an error when not enable to release the shared-lock as writer:

```ts file=./samples/shared-lock-release-writer-or-fail.ts

```

The `refreshWriterOrFail` method is the same `refreshWriter` method but it throws an error when not enable to refresh the shared-lock as writer:

```ts file=./samples/shared-lock-refresh-writer-or-fail.ts

```

The `runWriterOrFail` method automatically manages shared-lock acquisition and release as writer around function execution.
It calls `acquireWriterOrFail` before invoking the function and calls `releaseWriter` in a finally block, ensuring the shared-lock is always freed, even if an error occurs during execution.

```ts file=./samples/shared-lock-run-writer-or-fail.ts

```

> [!NOTE]
>
> Note the method throws an error when the shared-lock cannot be acquired as writer.

> [!NOTE]
>
> You can provide synchronous Invocable or async/promisable invocable as values for the `runWriterOrFail` method.

The `runWriterStream` method keeps the shared-lock acquired as writer for the whole lifetime of a stream.
It takes an `AsyncIterable` and returns a `ReadableStream` that calls `acquireWriterOrFail` when the stream is first read and calls `releaseWriter` once the stream finishes, whether it is drained, the consumer stops early or the stream throws.

```ts file=./samples/shared-lock-run-writer-stream.ts

```

> [!NOTE]
>
> The returned `ReadableStream` can be read with `getReader()`, handed to a web `Response`, or iterated with `for await … of`.

> [!NOTE]
>
> The writer lock is not acquired until the first value is requested, so creating the stream does not lock anything yet.

> [!NOTE]
>
> Note the stream errors, before yielding any value, when the shared-lock cannot be acquired as writer. No release is attempted when the acquire fails, and the release is awaited so the writer lock is not returned midway through teardown.

### Additional reader methods

The `releaseReaderOrFail` method is the same `releaseReader` method but it throws an error when not enable to release the shared-lock as reader:

```ts file=./samples/shared-lock-release-reader-or-fail.ts

```

The `refreshReaderOrFail` method is the same `refreshReader` method but it throws an error when not enable to refresh the shared-lock as reader:

```ts file=./samples/shared-lock-refresh-reader-or-fail.ts

```

The `runReaderOrFail` method automatically manages shared-lock acquisition and release as reader around function execution.
It calls `acquireReaderOrFail` before invoking the function and calls `releaseReader` in a finally block, ensuring the shared-lock is always freed, even if an error occurs during execution.

```ts file=./samples/shared-lock-run-reader-or-fail.ts

```

> [!NOTE]
>
> Note the method throws an error when the shared-lock cannot be acquired as reader.

> [!NOTE]
>
> You can provide synchronous Invocable or async/promisable invocable as values for the `runReaderOrFail` method.

The `runReaderStream` method keeps a reader slot acquired for the whole lifetime of a stream.
It takes an `AsyncIterable` and returns a `ReadableStream` that calls `acquireReaderOrFail` when the stream is first read and calls `releaseReader` once the stream finishes, whether it is drained, the consumer stops early or the stream throws.

```ts file=./samples/shared-lock-run-reader-stream.ts

```

> [!NOTE]
>
> The returned `ReadableStream` can be read with `getReader()`, handed to a web `Response`, or iterated with `for await … of`.

> [!NOTE]
>
> A reader slot is not acquired until the first value is requested, so creating the stream does not take a slot yet.

> [!NOTE]
>
> Note the stream errors, before yielding any value, when the shared-lock cannot be acquired as reader. No release is attempted when the acquire fails, and the release is awaited so the reader slot is not returned midway through teardown.

### Additional methods

The `forceRelease` method releases the shared-lock regardless it its in reader or writer mode:

```ts file=./samples/shared-lock-force-release.ts

```

The `clear` method on `SharedLockFactory` removes every shared-lock entry managed by the factory's adapter. It delegates to the adapter's `removeByPrefix("")`:

```ts file=./samples/shared-lock-factory-clear.ts

```

### SharedLock instance variables

The `SharedLock` class exposes instance variables such as:

```ts file=./samples/shared-lock-instance-variables.ts

```

### SharedLock id

By default the shared-lock id is autogenerated but it can also manually defined.

```ts file=./samples/shared-lock-custom-id.ts

```

> [!NOTE]
>
> Manually defining shared-lock id is primarily useful for debugging or implementing manual resource controll by the end user.

> [!WARNING]
>
> In most cases, setting a shared-lock id is unnecessary.

### Retrying acquiring shared-lock as writer by attempts

To retry acquiring shared-lock as writer you can use the [`retry`](/docs/components/reliability/resilience/#retry) middleware.

Retrying acquiring shared-lock as writer with `acquireWriterOrFail` method:

```ts file=./samples/shared-lock-retry-writer-acquire-or-fail.ts

```

Retrying acquiring sharedLock as writer with `acquireWriter` method:

```ts file=./samples/shared-lock-retry-writer-acquire.ts

```

Retrying acquiring shared-lock as writer with `runWriterOrFail` method:

```ts file=./samples/shared-lock-retry-writer-run-or-fail.ts

```

### Retrying acquiring shared-lock as reader by attempts

To retry acquiring shared-lock as reader you can use the [`retry`](/docs/components/reliability/resilience/#retry) middleware.

Retrying acquiring shared-lock as reader with `acquireReaderOrFail` method:

```ts file=./samples/shared-lock-retry-reader-acquire-or-fail.ts

```

Retrying acquiring sharedLock as reader with `acquireReader` method:

```ts file=./samples/shared-lock-retry-reader-acquire.ts

```

Retrying acquiring shared-lock as reader with `runReaderOrFail` method:

```ts file=./samples/shared-lock-retry-reader-run-or-fail.ts

```

### Retrying acquiring shared-lock as writer by interval

To retry acquiring shared-lockas as writer at regular intervals you can use the [`retryInterval`](/docs/components/reliability/resilience/#retry_by_interval) middleware.

Retrying acquiring shared-lock with `acquireWriterOrFail` method:

```ts file=./samples/shared-lock-retry-interval-writer-acquire-or-fail.ts

```

Retrying acquiring shared-lock with `acquireWriter` method:

```ts file=./samples/shared-lock-retry-interval-writer-acquire.ts

```

Retrying acquiring shared-lock with `runWriterOrFail` method:

```ts file=./samples/shared-lock-retry-interval-writer-run-or-fail.ts

```

> [!WARNING]
>
> Note using `retryInterval` middleware with shared-lock acquiring in a HTTP request handler is discouraged because it blocks the HTTP request handler causing the handler wait until the shared-lock becomes available or the timeout is reached. This will delay HTTP request handler to generate response and will make frontend app slow because of HTTP request handler.

### Retrying acquiring shared-lock as reader by interval

To retry acquiring shared-lockas as reader at regular intervals you can use the [`retryInterval`](/docs/components/reliability/resilience/#retry_by_interval) middleware.

Retrying acquiring shared-lock with `acquireReaderOrFail` method:

```ts file=./samples/shared-lock-retry-interval-reader-acquire-or-fail.ts

```

Retrying acquiring shared-lock with `acquireReader` method:

```ts file=./samples/shared-lock-retry-interval-reader-acquire.ts

```

Retrying acquiring shared-lock with `runReaderOrFail` method:

```ts file=./samples/shared-lock-retry-interval-reader-run-or-fail.ts

```

> [!WARNING]
>
> Note using `retryInterval` middleware with shared-lock acquiring in a HTTP request handler is discouraged because it blocks the HTTP request handler causing the handler wait until the shared-lock becomes available or the timeout is reached. This will delay HTTP request handler to generate response and will make frontend app slow because of HTTP request handler.

### Serialization and deserialization of shared-lock

SharedLocks can be serialized, allowing them to be transmitted over the network to another server and later deserialized for reuse.
This means you can, for example, acquire the shared-lock on the main server, transfer it to a queue worker server, and release it there.
In order to serialize or deserialize a shared-lock you need pass an object that implements [`ISerderRegister`](/docs/components/foundation/serde/) contract like the [`Serde`](/docs/components/foundation/serde/) class to `SharedLockFactory`.

Manually serializing and deserializing the shared-lock:

```ts file=./samples/shared-lock-manual-serialization.ts

```

> [!CAUTION]
>
> When serializing or deserializing a shared-lock, you must use the same `Serde` instances that were provided to the `SharedLockFactory`. This is required because the `SharedLockFactory` injects custom serialization logic for `ISharedLock` instance into `Serde` instances.

> [!NOTE]
>
> Note you only need manuall serialization and deserialization when integrating with external libraries.

As long you pass the same `Serde` instances with all other components you dont need to serialize and deserialize the shared-lock manually.

```ts file=./samples/shared-lock-event-bus-serialization.ts

```

### Separating shared-lock creation from manipulation

The library includes 4 additional contracts:

- [`ISharedLock`](/api/shared-lock/contracts/type-aliases/isharedlock/) - Allows only for manipulating of the shared-lock.

- [`IWriterLock`](/api/shared-lock/contracts/type-aliases/iwriterlock/) - Allows only for manipulating of the shared-lock as writer.

- [`IReaderSemaphore`](/api/shared-lock/contracts/type-aliases/ireadersemaphore/) - Allows only for manipulating of the shared-lock as reader.

- [`ISharedLockFactory`](/api/shared-lock/contracts/type-aliases/isharedlockfactory/) - Allows only for creation of shared-locks.

## Further information

For further information refer to [`eridu-tech/shared-lock`](/api/shared-lock/core/) API docs.
