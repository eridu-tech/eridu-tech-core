---
title: "ExecutionContext usage"
description: "The eridu-tech/execution-context module provides a type-safe, composable, and environment-agnostic way to store and propagate contextual data (such as r..."
sidebar:
    label: "Usage"
    order: 1
tags:
    - "executioncontext"
    - "usage"
    - "context"
seo:
    keywords:
        - "ExecutionContext"
        - "Usage"
        - "Context"
---

The `eridu-tech/execution-context` module provides a type-safe, composable, and environment-agnostic way to store and propagate contextual data (such as request IDs, user info, or tracing metadata) across async boundaries and function calls. `IExecutionContext` uses symbols internally for reliable context isolation.

## Initial configuration

To begin using the execution-context, you'll need to create and configure an instance:

```ts file=./samples/execution-context-initial-config.ts

```

## ExecutionContext basics

### Running code with context

You can run code within a context boundary, and all context values will be accessible throughout the call chain:

```ts file=./samples/run.ts

```

### Binding functions to context

You can bind a function to the current context, so it always executes with the captured context values:

```ts file=./samples/bind.ts

```

### Running streams with context

You can wrap an iterable so the iterable's own code runs inside a snapshot of the current context with `runStream()`. Both `Iterable` and `AsyncIterable` are supported, and the returned value is an iterable of the same kind. The source is not consumed until the returned iterable is iterated:

> [!WARNING]
>
> The `runStream()` method is experimental.

```ts file=./samples/run-stream.ts

```

The snapshot is captured when `runStream()` is called, not when iteration starts, so a stream created inside `run()` can still be iterated after the run has returned. When the returned stream is iterated outside an active context, the iterable's code runs inside the snapshot while the consumer's loop body keeps its own context, and mutations made inside the stream do not leak into the surrounding context. A `run`, `bind` or nested `runStream` created inside the stream starts from the stream snapshot and leaves it unchanged. If the stream is iterated while a context is already active (for example inside another `run()` or stream), that active context is used instead.

```ts file=./samples/run-stream-async.ts

```

> [!NOTE]
>
> Early exit (`break` or `iterator.return()`) and `iterator.throw()` also execute the iterable's `finally` and `catch` blocks inside the context used for the iteration (the captured snapshot when iterated outside an active context).

The `ExecutionContext` and `ProxyExecutionContext` classes both implement `runStream()`, and the overloads are part of `IExecutionContext` exported from `eridu-tech/execution-context/contracts`.

## Patterns

### Type safety with context tokens

You can enforce compile-time type safety by defining context tokens with specific types. `contextToken()` creates a token whose id becomes the unique symbol description stored in `ContextToken.contextKey`. Use `makeSerializableFactory()` to produce serializable copies.

> [!NOTE]
>
> See the [`contextToken`](/api/execution-context/contracts/functions/contexttoken/) and [`ContextTokenSettings`](/api/execution-context/contracts/type-aliases/contexttokensettings/) API docs for the settings type signature, fields, and defaults.

```ts file=./samples/type-safety.ts

```

### Schema validation with context tokens

A `contextToken()` can carry an optional Standard Schema in its `schema` setting. The schema is stored as `ContextToken.schema` and validates values synchronously:

- Writes through `add`, `put`, `update`, and their increment, decrement and push variants throw `ValidationError` (from `eridu-tech/utilities`) when the schema rejects the value.
- Reads through `get`, `getOr`, `getOrFail` and `contains` validate the stored value and throw `ValidationError` when it is rejected.
- Schema validation is synchronous; using an async schema throws a `TypeError`.

```ts file=./samples/schema-validation.ts

```

### In-place context mutations

Context mutation methods mutate the active context in place and return `void`. Call them sequentially to apply multiple changes:

```ts file=./samples/chainable.ts

```

### Conditional context updates

You can conditionally update the context:

```ts file=./samples/conditional.ts

```

### Serializing context tokens

`makeSerializableFactory(serdes)` from `eridu-tech/execution-context` registers a context-token transformer with one or more serdes and returns a function that produces serializable copies of tokens. A serializable token round-trips through the registered serde(s) by its `contextKey` label, so it can be serialized and restored across boundaries such as an event bus carrying execution context between servers.

- The returned token is a copy with `serializable: true`, preserving the original `contextKey` and `schema`; the source token is not mutated.
- Declare serializable tokens up front and reuse the same token object on both sides of serialization.
- Labels come from the `id` passed to `contextToken()` and must be unique; registering the same label again keeps the first token.
- The token symbol must have a description, which `contextToken()` always provides.

```ts file=./samples/serializable-token.ts

```

### Adapters

- **`AlsExecutionContextAdapter`**: Uses Node.js AsyncLocalStorage for async context propagation.
- **`NoOpExecutionContextAdapter`**: No-op adapter for testing or environments without async context support.

### Separating reading, updating, and execution concerns

The library includes several contracts that separate concerns for different use cases:

- [`IReadableContext`](/api/execution-context/contracts/type-aliases/ireadablecontext/): Read-only access to context values (safe for consumers that should not mutate context).
- [`IWritableContext`](/api/execution-context/contracts/type-aliases/iwritablecontext/): The write side of the context. Methods mutate the active context in place and return `void`.
- [`IContext`](/api/execution-context/contracts/type-aliases/icontext/): Combines `IReadableContext` and `IWritableContext` for full context management.
- [`IExecutionContextBase`](/api/execution-context/contracts/type-aliases/iexecutioncontextbase/): Adds execution boundary methods and `isInScope()` for context propagation and isolation.
- [`IExecutionContext`](/api/execution-context/contracts/type-aliases/iexecutioncontext/): Combines all of the above for complete context management and execution.

> [!NOTE]
>
> See the API docs for the complete method signatures of [`IExecutionContextBase`](/api/execution-context/contracts/type-aliases/iexecutioncontextbase/), [`IWritableContext`](/api/execution-context/contracts/type-aliases/iwritablecontext/), and [`IReadableContext`](/api/execution-context/contracts/type-aliases/ireadablecontext/).

## Further information

For further information refer to [`eridu-tech/execution-context`](/api/execution-context/core/) API docs.
