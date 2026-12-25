---
title: "Configuring RateLimiter policies"
description: "Every adapter takes a rateLimiterPolicy setting. The type field selects the policy and the remaining fields configure it. Import LIMITER POLICIES from e..."
sidebar:
    label: "Configuring policies"
    order: 4
---

Every adapter takes a `rateLimiterPolicy` setting. The `type` field selects the policy and the remaining fields configure it. Import `LIMITER_POLICIES` from `eridu-tech/rate-limiter/contracts`.

The adapter applies the configured policy internally; you configure it when constructing the adapter. When `rateLimiterPolicy` is omitted, adapters use the `FIXED_WINDOW` policy. The `backoffPolicy` setting defaults to `EXPONENTIAL`.

The limit itself is passed per call when you create a rate limiter:

```ts
rateLimiter.create("key", { limit: 5 });
```

## FixedWindowLimiter

The fixed-window policy counts attempts within a single fixed-length window. The `window` setting defaults to 1 second.

```ts file=./samples/fixed-window-limiter.ts

```

## SlidingWindowLimiter

The sliding-window policy counts attempts per window and weights the previous one. The `window` setting defaults to 1 second and `margin` defaults to one quarter of `window` (`window / 4`).

```ts file=./samples/sliding-window-limiter.ts

```

## Policy exports and state types

Import the policy symbols and types from `eridu-tech/rate-limiter/contracts`:

- `LIMITER_POLICIES` and `RateLimiterPolicySettingsEnum`
- `FixedWindowLimiterSettings`, `FixedWindowLimiterSettingsEnum`, `SlidingWindowLimiterSettings` and `SlidingWindowLimiterSettingsEnum`
- `FixedWindowLimiterMetrics` and `SlidingWindowLimiterMetrics` for per-policy metrics
- `AllowedState`, `BlockedState` and `AllRateLimiterState` for the stored policy state
- `FixedWindowLimiterStateEnum`, `SlidingWindowLimiterStateEnum` and `RateLimiterStateEnum` for the stored state tagged with the policy discriminant

## Further information

For further information refer to [`eridu-tech/rate-limiter`](/api/rate-limiter/) API docs.
