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

The proxy is container-agnostic. Its settings only require a `get` callback that returns the execution context to delegate to. `get` is called on every operation. `ProxyExecutionContext` is exported from `eridu-tech/execution-context`.

> [!NOTE]
>
> See the [`ProxyExecutionContextSettings`](/api/execution-context/core/type-aliases/proxyexecutioncontextsettings/) API docs for the settings type signature and the [`ProxyResolverSettings`](/api/utilities/contracts/type-aliases/proxyresolversettings/) type it builds on.

The proxy supports the [`IExecutionContext`](/api/execution-context/contracts/type-aliases/iexecutioncontext/) operations. Execution boundary methods (`run`, `bind`, `runStream`) and `isInScope()` resolve the execution context and delegate to it, or wrap iterables so their own code runs inside that context's snapshot. Reads and iteration resolve the execution context for each operation. Mutations resolve it for each operation, mutate in place, and return `void`.

> [!NOTE]
>
> See the [`IExecutionContext`](/api/execution-context/contracts/type-aliases/iexecutioncontext/) API docs for the complete list of operations and method signatures.

Because `get` is invoked lazily for every operation, the container must be initialized before any proxy method is called. The examples create the proxy before `container.init()`; it can be created before or after initialization.

## Provider function

`executionContextProvider` registers an `ExecutionContext` in the container and returns an `executionContext` token. Import it from `eridu-tech/execution-context/execution-context-provider` (it is also re-exported from `eridu-tech/execution-context`). The provider registers a value, so all resolutions return the same execution context instance.

> [!NOTE]
>
> See the [`executionContextProvider`](/api/execution-context/core/functions/executioncontextprovider/) API docs for the function signature and settings.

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

For further information refer to [`eridu-tech/execution-context`](/api/execution-context/core/) API docs.
