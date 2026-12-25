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

The proxy is container-agnostic. Its `ProxyExecutionContextSettings` only requires a `get` callback (a plain function typed as `InvocableFn<[], IExecutionContext>`, using the reusable `ProxyResolverSettings<IExecutionContext>` type from `eridu-tech/utilities/contracts`) that returns the execution context to delegate to. `get` is called on every operation. `ProxyExecutionContext` is exported from `eridu-tech/execution-context`.

The proxy supports the `IExecutionContext` operations:

- `run(invocable)` and `bind(fn)` resolve the execution context and delegate to it.
- `runStream(iterable)` resolves the execution context and wraps the `Iterable` or `AsyncIterable` so its own code runs inside that context's snapshot.
- `isInScope()`, reads such as `get`, `exists`, `missing`, `contains`, `getOr` and `getOrFail`, and iteration through `keys()`, `values()` and `[Symbol.iterator]()` resolve the execution context for each operation.
- Mutations such as `add`, `put`, `update`, `remove`, `clear`, the increment/decrement/push helpers and `when()` resolve the execution context for each operation, mutate it in place, and return `void`.

Because `get` is invoked lazily for every operation, the container must be initialized before any proxy method is called. The examples create the proxy before `container.init()`; it can be created before or after initialization.

## Provider function

`executionContextProvider` registers an `ExecutionContext` in the container. It accepts an `adapter` and an optional `enhance` callback, and returns an `executionContext` token. Import it from `eridu-tech/execution-context/execution-context-provider` (it is also re-exported from `eridu-tech/execution-context`). The provider registers a value, so all resolutions return the same execution context instance.

## Initial configuration

Create the container, register the execution context, and wrap it with `ProxyExecutionContext`:

#### 1. Create the dependency injection container

```ts file=./samples/container.ts

```

#### 2. Register the execution context and create the proxy

```ts file=./samples/execution-context-di.ts

```

## Usage

The example below is minimal. For full behavior and validation rules, see the [ExecutionContext usage guide](/docs/components/foundation/execution_context/execution_context_usage/).

### 1. Running code with context

`run()` resolves the execution context and runs the callback inside its scope. Inside that scope, `put()` stores a value for a context token:

```ts file=./samples/execution-context-di-run.ts

```

## Further information

For further information refer to [`eridu-tech/execution-context`](/api/execution-context/) API docs.
