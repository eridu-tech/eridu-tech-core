---
title: "Generic pool"
description: "The eridu-tech/generic-pool component reuses expensive resources instead of creating a new one for every call. The examples below pool SFTP connections..."
sidebar:
    order: 7
tags:
    - "utilities"
seo:
    keywords:
        - "Utilities"
---

The `eridu-tech/generic-pool` component reuses expensive resources instead of creating a new one for every call. The examples below pool SFTP connections created with `ssh2-sftp-client`, which are slow to open and cannot be shared by concurrent operations.

## Contracts

The contracts are exported from `eridu-tech/generic-pool/contracts`:

- `IResourceFactory` creates a resource, destroys it and optionally validates it before it is reused.
- `IGenericPoolBase` borrows a client with `acquireOrFail()`, returns it with `release()`, runs a callback with a client through `run()`, and holds a client for the lifetime of a stream through `runStream()`. `runStream()` takes an `AsyncIterable` and returns a `ReadableStream`.
- `IGenericPool` extends `IGenericPoolBase` with `close()`.

## QueuePool

`QueuePool` creates resources on demand and queues callers in first-in-first-out order when no resource is available. An `SftpClient` is connected when the pool creates it and ended when the pool destroys it:

```ts file=./samples/queue-pool.ts

```

The pool is configured with the following settings:

- `maxResources` - Maximum number of resources the pool can create. Default `10`.
- `maxWaitSize` - Maximum number of callers that can wait for a resource, `null` means no limit. Default `null`.

```ts file=./samples/queue-pool-settings.ts

```

Instead of `run()`, you can borrow a client manually. Always release it when you are done, preferably in a `finally` block:

```ts file=./samples/queue-pool-acquire-release.ts

```

`run()` releases the client when the callback returns, which is too early for a stream that the caller keeps reading. `runStream()` keeps the client until the stream ends, whether it was read to the end, stopped early or failed, and releases it exactly once. The release is awaited after the wrapped stream has closed, so the client is never handed back midway through teardown. The returned `ReadableStream` yields the same chunks as the stream you pass in:

```ts file=./samples/queue-pool-run-stream.ts

```

`runStream(stream, client)` takes the async iterable to bind and a client you already acquired, and returns a `ReadableStream` that can be read with `getReader()` or iterated with `for await … of`. The pool never acquires a client for you, and a stream that is never read does not release its client, so release it yourself in that case.

A recycled connection is checked with the optional `IResourceFactory.validate()`. When it returns `false` or throws, the connection is ended and replaced, and the caller goes back to the front of the queue. Here `cwd()` reports whether the connection still responds:

```ts file=./samples/queue-pool-validate.ts

```

Closing the pool ends all idle connections and rejects every waiting caller. Connections that are still borrowed are ended when they are released:

```ts file=./samples/queue-pool-close.ts

```

## NoOpPool

`NoOpPool` gives the same client to every caller and ignores releases. Its `runStream()` returns `ReadableStream.from(stream)` without releasing the client. Use it when the connection is already exclusive, for example when your application opens one connection itself:

```ts file=./samples/no-op-pool.ts

```

## Errors

`acquireOrFail()` rejects with `UnableToAcquireError` when a client cannot be acquired, for example when the wait queue is full or the pool has been closed:

```ts file=./samples/unable-to-acquire-error.ts

```

## Usage in the library

The FTP and SFTP clients in `eridu-tech/infra/ftp-pool` and `eridu-tech/infra/sftp-pool` use this component to pool their clients, so concurrent operations do not share one connection. `FtpFactory` and `SftpFactory` are `IResourceFactory` implementations that `ftpPool()` and `sftpPool()` combine with a pool. The FTP and SFTP file storage adapters hand the streams they return to `runStream()`, so the client is not released while the stream is still being read.

## Further information

For further information refer to [`eridu-tech/generic-pool`](/api/generic-pool/) API docs.
