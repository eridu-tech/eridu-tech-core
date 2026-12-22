---
title: "Backoff policies"
description: "The eridu-tech/backoff-policies component"
sidebar:
    order: 4
tags:
    - "utilities"
seo:
    keywords:
        - "Utilities"
---

The `eridu-tech/backoff-policies` component

## Predefined backoff policies

The library includes predefined backoff policies:

- `constantBackoff` - Constant backoff policy with jitter

```ts file=./samples/constant-backoff.ts

```

- `exponentialBackoff` - Exponential backoff policy with jitter

```ts file=./samples/exponential-backoff.ts

```

- `linearBackoff` - Linear backoff policy with jitter

```ts file=./samples/linear-backoff.ts

```

- `polynomialBackoff` - Polynomial backoff policy with jitter

```ts file=./samples/polynomial-backoff.ts

```

## Further information

For further information refer to [`eridu-tech/backoff-policies`](https://eridu-tech.github.io/eridu-tech-core/modules/BackoffPolicy.html) API docs.
