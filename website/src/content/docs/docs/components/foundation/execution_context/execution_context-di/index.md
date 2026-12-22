---
title: "DI Integration"
description: "The ProxyExecutionContext class provides an IExecutionContext whose underlying execution context is resolved from a DI container."
sidebar:
    label: "DI integration"
    order: 2
tags:
    - "executioncontext"
    - "di"
    - "dependency-injection"
seo:
    title: "ExecutionContext DI Integration"
    keywords:
        - "ExecutionContext"
        - "DI"
        - "Dependency injection"
---

The `ProxyExecutionContext` class provides an [`IExecutionContext`](/docs/components/foundation/execution_context/execution_context_usage/) whose underlying execution context is resolved from a [DI container](/docs/components/foundation/di/).

The proxy supports the `IExecutionContext` operations:

- `run(invocable)` resolves the execution context and runs the invocable inside its context.
- `runStream(iterable)` resolves the execution context and wraps the iterable so its own code runs inside that context's snapshot.
- Reads such as `get`, `exists`, `missing`, `contains`, `getOr` and `getOrFail` resolve the execution context for each operation.
- Mutations such as `put`, `add`, `update`, `remove` and `when` return an `IContext`. A chain of mutations reuses a single resolution, so chained mutations are applied to the same execution context.

The proxy resolves the execution context lazily, so it supports the container's configured lifetimes. Scoped registrations must be used inside `container.run()`, while singleton and transient registrations can be used once `container.init()` has been awaited. Create the proxy **before** calling `init()`.

## Initial configuration

Create the container, register the execution context, and wrap it with `ProxyExecutionContext`:

#### 1. Create the dependency injection container

```ts file=./samples/container.ts

```

#### 2. Register the execution context and create the proxy

```ts file=./samples/execution-context-di.ts

```

## Usage

### 1. Running code with context

You can run code within a context boundary through the proxy. The context values are accessible throughout the call chain:

```ts file=./samples/execution-context-di-run.ts

```

### 2. Reading context values

Read operations are resolved from the container and delegated to the execution context:

```ts file=./samples/execution-context-di-read.ts

```

`getOrFail()` throws a `NotFoundExecutionContextError` when the token is missing. Import it from `eridu-tech/execution-context/contracts` to catch it.

### 3. Chaining mutations

Mutating operations return an `IContext`, so a group of mutations can be chained:

```ts file=./samples/execution-context-di-chain.ts

```

The chain keeps the resolution of the execution context, so every mutation in it targets the same instance.

### 4. Conditional updates

You can conditionally update the context with `when()`:

```ts file=./samples/execution-context-di-conditional.ts

```

### 5. Scoped lifetime

A scoped registration is resolved for each operation, so the proxy has to be used inside `container.run()`:

```ts file=./samples/execution-context-di-scoped.ts

```

Resolving the proxy outside of a scope throws an error.

## Further information

For further information refer to [`eridu-tech/execution-context`](https://eridu-tech.github.io/eridu-tech-core/modules/ExecutionContext.html) API docs.
