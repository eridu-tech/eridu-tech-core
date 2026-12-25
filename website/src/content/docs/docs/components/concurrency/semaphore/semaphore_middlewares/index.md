---
title: "Semaphore middlewares"
description: "To begin using the semaphore middlewares, you'll need to create and configure a SemaphoreFactoryResolver instance:"
sidebar:
    label: "Middlewares"
    order: 5
tags:
    - "semaphore"
    - "middlewares"
    - "aop"
seo:
    keywords:
        - "Semaphore"
        - "Middlewares"
        - "AOP"
---

## Initial configuration

To begin using the semaphore middlewares, you'll need to create and configure a `SemaphoreFactoryResolver` instance:

```ts file=./samples/semaphore.ts

```

## withSemaphoreFactory middleware {#with_semaphore_factory_middleware}

The Semaphore middleware wraps function calls with a distributed semaphore, limiting the number of concurrent executions across processes. Before executing the wrapped function, a slot is acquired on a key derived from the function's arguments. If the maximum number of concurrent slots (`limit`) has already been reached, the call waits (or fails immediately for non-blocking semaphores) until a slot becomes available.

### Usage

```ts file=./samples/with-semaphore.ts

```

Calling `withSemaphore()` directly uses the resolver's default adapter (`memory`). Use `withSemaphore.use("redis")` to run the wrapped function through a specific registered adapter.

> [!NOTE]
>
> Here is a complete list of settings for the [`withSemaphore`](/api/semaphore/middlewares/type-aliases/withsemaphoresettings/) function.

## withHttpSemaphoreError middleware {#with_http_semaphore_error_middleware}

The `withHttpSemaphoreError` middleware converts every semaphore error thrown by the wrapped endpoint or downstream middleware into an `HttpError`, so the request fails with a meaningful status code instead of a generic `500`. Errors that are not semaphore errors are rethrown untouched, and the original error is preserved as the `cause`.

### Usage

```ts file=./samples/with-http-semaphore-error.ts

```

### Status codes

- `429` — `LimitReachedSemaphoreError`
- `409` — `FailedRefreshSemaphoreError`, `FailedReleaseSemaphoreError`
- `503` — `UnableToAcquireSemaphoreError`, `UnableToReleaseSemaphoreError`, `UnableToForceReleaseAllSemaphoreError`, `UnableToRefreshSemaphoreError`, `UnableToGetStateSemaphoreError`

A `429` response means the semaphore has no free slot left. A `409` response means the caller's slot is no longer valid. A `503` response means the semaphore adapter failed, so the same request can be retried later. The original error is preserved as the `cause`, and no identifiers are exposed in the response body.

## Further information

For further information refer to [`eridu-tech/semaphore`](/api/semaphore/core/) API docs.
