---
title: "SharedLock middlewares"
description: "To begin using the shared-lock middlewares, you'll need to create and configure a SharedLockFactoryResolver instance:"
sidebar:
    label: "Middlewares"
    order: 5
tags:
    - "sharedlock"
    - "middlewares"
    - "aop"
seo:
    keywords:
        - "SharedLock"
        - "Middlewares"
        - "AOP"
---

## Initial configuration

To begin using the shared-lock middlewares, you'll need to create and configure a `SharedLockFactoryResolver` instance:

```ts file=./samples/shared-lock.ts

```

## withSharedLockFactory middleware {#with_shared_lock_factory_middleware}

The SharedLock middleware wraps function calls with a distributed shared lock (reader-writer lock), providing concurrency control with two access modes: **Reader mode** (`"READER"`) allows multiple callers to execute the wrapped function concurrently as long as no writer holds the lock, while **Writer mode** (`"WRITER"`) grants exclusive access. Before executing the wrapped function, the appropriate lock is acquired on a key derived from the function's arguments.

### Usage

```ts file=./samples/with-shared-lock.ts

```

Calling `withSharedLock()` directly uses the resolver's default adapter (`memory`). Use `withSharedLock.use("redis")` to run the wrapped function through a specific registered adapter.

> [!NOTE]
>
> Here is a complete list of settings for the [`withSharedLock`](/api/shared-lock/middlewares/type-aliases/withsharedlockfactorysettings/) function.

## withHttpSharedLockError middleware {#with_http_shared_lock_error_middleware}

The `withHttpSharedLockError` middleware converts every shared-lock error (reader semaphore, writer lock and shared-lock errors) thrown by the wrapped endpoint or downstream middleware into an `HttpError`, so the request fails with a meaningful status code instead of a generic `500`. Errors that are not shared-lock errors are rethrown untouched, and the original error is preserved as the `cause`.

### Usage

```ts file=./samples/with-http-shared-lock-error.ts

```

### Status codes

- `429` — `LimitReachedReaderSemaphoreError`
- `409` — `FailedRefreshReaderSemaphoreError`, `FailedReleaseReaderSemaphoreError`, `FailedAcquireWriterLockError`, `FailedRefreshWriterLockError`, `FailedReleaseWriterLockError`
- `503` — `UnableToAcquireReaderSemaphoreError`, `UnableToReleaseReaderSemaphoreError`, `UnableToRefreshReaderSemaphoreError`, `UnableToAcquireWriterLockError`, `UnableToReleaseWriterLockError`, `UnableToRefreshWriterLockError`, `UnableToForceReleaseSharedLockError`, `UnableToGetStateSharedLockError`

A `429` response means the reader semaphore has no free slot left. A `409` response means the caller's slot or lock is no longer valid or is owned by another caller. A `503` response means the shared-lock adapter failed, so the same request can be retried later. The original error is preserved as the `cause`, and no identifiers are exposed in the response body.

## Further information

For further information refer to [`eridu-tech/shared-lock`](/api/shared-lock/core/) API docs.
