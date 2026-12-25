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

## Contracts

The contracts are exported from `eridu-tech/backoff-policies/contracts`:

- [`BackoffPolicy`](/api/backoff-policies/contracts/type-aliases/backoffpolicy/) - Computes the delay before the next retry attempt from the attempt index and error.
- [`DynamicBackoffPolicy`](/api/backoff-policies/contracts/type-aliases/dynamicbackoffpolicy/) - Settings supplied directly or resolved from the error through an invocable.

> [!NOTE]
>
> See the linked API docs for the contract type signatures and method signatures.

```ts file=./samples/backoff-policy-contract.ts

```

## Further information

For further information refer to [`eridu-tech/backoff-policies`](/api/backoff-policies/core/) API docs.
