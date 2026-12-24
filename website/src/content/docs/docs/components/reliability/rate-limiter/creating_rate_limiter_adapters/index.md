---
title: "Creating RateLimiter adapters"
description: "In order to create an adapter you need to implement the IRateLimiterAdapter contract."
sidebar:
    label: "Creating adapters"
    order: 5
tags:
    - "ratelimiter"
    - "creating-adapters"
seo:
    keywords:
        - "RateLimiter"
        - "Creating adapters"
---

## Implementing your custom IRateLimiterAdapter

In order to create an adapter you need to implement the [`IRateLimiterAdapter`](/api/rate-limiter/contracts/type-aliases/iratelimiteradapter/) contract.

Every adapter owns its own persistence. There is no storage-adapter plug-in point: an adapter that needs external storage creates its schema in `init()` and removes it in `deInit()`, and applies the `backoffPolicy` and `rateLimiterPolicy` settings internally.

```ts file=./samples/custom-rate-limiter-adapter.ts

```

## Implementing your custom rate-limiter factory class

In some cases, you may need to implement a custom [`RateLimiterFactory`](/api/rate-limiter/classes/ratelimiterfactory/) class to optimize performance for your specific technology stack. You can then directly implement the [`IRateLimiterFactory`](/api/rate-limiter/contracts/type-aliases/iratelimiterfactory/) contract.

## Further information

For further information refer to [`eridu-tech/rate-limiter`](/api/rate-limiter/) API docs.
