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

The [`ProxyExecutionContext`](/api/execution-context/core/classes/proxyexecutioncontext/) class provides an [`IExecutionContext`](/docs/components/foundation/execution_context/execution_context_usage/) whose underlying execution context is resolved from a [DI container](/docs/components/foundation/di/).

## Initial configuration

### 1. Create the dependency injection container

```ts file=./samples/container.ts

```

### 2. Register the provider

[`executionContextProvider`](/api/execution-context/core/functions/executioncontextprovider/) registers an [`ExecutionContext`](/api/execution-context/core/classes/executioncontext/) in the container and returns an `executionContext` token. The provider registers a value, so all resolutions return the same execution context instance.

```ts file=./samples/register-execution-context-provider.ts

```

### 3. Create the proxy

```ts file=./samples/execution-context-di.ts

```

## Usage

The example below is minimal. For full behavior and validation rules, see the [ExecutionContext usage guide](/docs/components/foundation/execution_context/execution_context_usage/).

### 1. Running code with context

`run()` resolves the execution context and runs the callback inside its scope. Inside that scope, `put()` stores a value for a context token:

```ts file=./samples/execution-context-di-run.ts

```

## Further information

For further information refer to [`execution-context`](/api/execution-context/) API docs.
