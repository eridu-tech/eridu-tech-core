---
title: "Lock middlewares"
description: "To begin using the lock middlewares, you'll need to create and configure a LockFactoryResolver instance:"
sidebar:
    label: "Middlewares"
    order: 5
tags:
    - "lock"
    - "middlewares"
    - "aop"
seo:
    keywords:
        - "Lock"
        - "Middlewares"
        - "AOP"
---

## Initial configuration

To begin using the lock middlewares, you'll need to create and configure a `LockFactoryResolver` instance:

```ts file=./samples/lock.ts

```

## withLockFactory middleware {#with_lock_factory_middleware}

The Lock middleware wraps function calls with a distributed lock, ensuring mutual exclusion across processes. Before executing the wrapped function, a lock is acquired on a key derived from the function's arguments. If another process already holds the lock, the call waits (or fails immediately for non-blocking locks) until the lock is released.

### Usage

```ts file=./samples/with-lock.ts

```

Calling `withLock()` directly uses the resolver's default adapter (`memory`). Use `withLock.use("redis")` to run the wrapped function through a specific registered adapter.

> [!NOTE]
>
> Here is a complete list of settings for the [`withLock`](/api/lock/middlewares/type-aliases/withlocksettings/) function.

## withHttpLockError middleware {#with_http_lock_error_middleware}

The `withHttpLockError` middleware converts every lock error thrown by the wrapped endpoint or downstream middleware into an `HttpError`, so the request fails with a meaningful status code instead of a generic `500`. Errors that are not lock errors are rethrown untouched, and the original error is preserved as the `cause`.

### Usage

```ts file=./samples/with-http-lock-error.ts

```

### Status codes

- `409` — `FailedAcquireLockError`, `FailedRefreshLockError`, `FailedReleaseLockError`
- `503` — `UnableToAcquireLockError`, `UnableToReleaseLockError`, `UnableToForceReleaseLockError`, `UnableToRefreshLockError`, `UnableToGetStateLockError`

A `409` response means the lock is owned by another caller or is no longer valid. A `503` response means the lock adapter failed, so the same request can be retried later. The original error is preserved as the `cause`, and no identifiers are exposed in the response body.

## Further information

For further information refer to [`eridu-tech/lock`](/api/lock/core/) API docs.
