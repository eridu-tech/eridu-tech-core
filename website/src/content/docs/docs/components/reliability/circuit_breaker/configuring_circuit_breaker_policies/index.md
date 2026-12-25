---
title: "Configuring CircuitBreaker policies"
description: "Every adapter takes a circuitBreakerPolicy setting. The type field selects the policy and the remaining fields configure it. Import BREAKER POLICIES fro..."
sidebar:
    label: "Configuring policies"
    order: 4
---

Every adapter takes a `circuitBreakerPolicy` setting. The `type` field selects the policy and the remaining fields configure it. Import `BREAKER_POLICIES` from `eridu-tech/circuit-breaker/contracts`.

## ConsecutiveBreaker

The consecutive policy breaks after n requests in a row fail.

```ts file=./samples/consecutive-breaker.ts

```

## CountBreaker

The count policy breaks after a proportion of requests in a count based sliding window fail.

```ts file=./samples/count-breaker.ts

```

## SamplingBreaker

The sampling policy breaks after a proportion of requests over a time period fail.

```ts file=./samples/sampling-breaker.ts

```

## Exported policy types

`eridu-tech/circuit-breaker/contracts` also exports the policy settings and the stored metrics and state types applied by the adapters:

- Settings: `ConsecutiveBreakerSettings`, `CountBreakerSettings` and `SamplingBreakerSettings`, their `ConsecutiveBreakerSettingsEnum`, `CountBreakerSettingsEnum` and `SamplingBreakerSettingsEnum` variants, and `CircuitBreakerPolicySettingsEnum`.
- Metrics: `ConsecutiveBreakerMetrics`, `CountBreakerMetrics`, `Sample` and `SamplingBreakerMetrics`.
- State: `ClosedState`, `HalfOpenState`, `OpenState`, `IsolatedState` and `AllCircuitBreakerState`.
- Stored policy state: `ConsecutiveBreakerStateEnum`, `CountBreakerStateEnum`, `SamplingBreakerStateEnum` and `CircuitBreakerStateEnum`.

Each adapter applies the selected policy internally, so these types describe the stored metrics and state rather than a public policy class.

## Further information

For further information refer to [`eridu-tech/circuit-breaker`](/api/circuit-breaker/core/) API docs.
