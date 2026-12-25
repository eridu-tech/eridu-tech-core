---
title: "Creating CircuitBreaker adapters"
description: "In order to create an adapter you need to implement the ICircuitBreakerAdapter contract."
sidebar:
    label: "Creating adapters"
    order: 5
tags:
    - "circuitbreaker"
    - "creating-adapters"
seo:
    keywords:
        - "CircuitBreaker"
        - "Creating adapters"
---

## Implementing your custom ICircuitBreakerAdapter

In order to create an adapter you need to implement the [`ICircuitBreakerAdapter`](/api/circuit-breaker/contracts/type-aliases/icircuitbreakeradapter/) contract.

Every adapter owns its own persistence. There is no storage-adapter plug-in point: an adapter that needs external storage creates its schema in `init()` and removes it in `deInit()`, and applies the `backoffPolicy` and `circuitBreakerPolicy` settings internally.

The contract covers reading and updating state, isolating a key, tracking failures and successes, resetting a key, and removing entries by prefix. `removeByPrefix` removes every entry whose key starts with the literal `prefix`; passing an empty prefix removes every entry.

> [!NOTE]
>
> See the [`ICircuitBreakerAdapter`](/api/circuit-breaker/contracts/type-aliases/icircuitbreakeradapter/) API docs for the contract type signature and method signatures.

## Implementing your custom circuit-breaker factory class

In some cases, you may need to implement a custom [`CircuitBreakerFactory`](/api/circuit-breaker/core/classes/circuitbreakerfactory/) class to optimize performance for your specific technology stack. You can then directly implement the [`ICircuitBreakerFactory`](/api/circuit-breaker/contracts/type-aliases/icircuitbreakerfactory/) contract.

The factory contract requires `create` and `clear`. `clear` removes every entry managed by the factory's adapter; the built-in `CircuitBreakerFactory` delegates it to `adapter.removeByPrefix("")`.

> [!NOTE]
>
> See the [`ICircuitBreakerFactory`](/api/circuit-breaker/contracts/type-aliases/icircuitbreakerfactory/) API docs for the contract type signature and method signatures.

## Further information

For further information refer to [`eridu-tech/circuit-breaker`](/api/circuit-breaker/core/) API docs.
