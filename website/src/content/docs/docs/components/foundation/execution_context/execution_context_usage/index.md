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

You can enforce compile-time type safety by defining context tokens with specific types. `contextToken(id, settings?)` creates a token whose id becomes the unique symbol description stored in `ContextToken.contextKey`; the optional settings carry a `schema`, `ContextToken.serializable` defaults to `false` (use `makeSerializableFactory()` to produce serializable copies), and the optional `_type` field is used only for inference:

```ts file=./samples/type-safety.ts

```

### Schema validation with context tokens

`contextToken(id, settings?)` accepts a `ContextTokenSettings<TType>` object with an optional Standard Schema (`schema`). The schema is stored as `ContextToken.schema` and validates values synchronously:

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

- `IReadableContext`: Read-only access to context values (safe for consumers that should not mutate context).
- `IWritableContext`: The write side of the context: `add`, `put`, `update`, `remove`, `clear`, the increment/decrement helpers, the push helpers, and `when()`. Methods mutate the active context in place and return `void`.
- `IContext`: `IReadableContext & IWritableContext`, for full context management.
- `IExecutionContextBase`: Adds execution boundary methods (run, bind, runStream) and `isInScope()` for context propagation and isolation.
- `IExecutionContext`: Combines all of the above for complete context management and execution.

#### `IExecutionContextBase`

- `isInScope()` — Returns `true` when a context is active in the current scope.
- `run(invocable)` — Runs a function within the current execution-context. All context values are accessible during execution.
- `bind(fn)` — Returns a new function that, when called, executes the original function within the captured context.
- `runStream(iterable)` — Wraps an `Iterable` or `AsyncIterable` so the iterable's own code executes within a snapshot of the captured context.

#### `IWritableContext`

- `add(token, value)` — Adds a value only if it doesn't already exist. No-op if the key exists.
- `put(token, value)` — Sets or overwrites a value for the token.
- `putIncrement(token, settings)` — Initializes (if missing) and increments a numeric value. Optional max cap.
- `putDecrement(token, settings)` — Initializes (if missing) and decrements a numeric value. Optional min floor.
- `putPush(token, ...values)` — Initializes (if missing) and pushes values to an array.
- `update(token, value)` — Updates a value only if it exists. No-op if missing.
- `updateIncrement(token, settings)` — Increments a numeric value only if it exists. Optional max cap.
- `updateDecrement(token, settings)` — Decrements a numeric value only if it exists. Optional min floor.
- `updatePush(token, ...values)` — Pushes values to an array only if it exists. No-op if missing.
- `remove(token)` — Removes a value from the context.
- `clear()` — Removes all values from the current context scope.
- `when(condition, ...invocables)` — Conditionally applies operations if the condition is true.

#### `IReadableContext`

- `contains(token, matchValue)` — Checks if an array context value contains a specific item or matches a predicate.
- `exists(token)` — Checks if a value exists for the token.
- `missing(token)` — Checks if a value is missing for the token.
- `get(token)` — Retrieves a value or null if not found.
- `getOr(token, defaultValue)` — Retrieves a value or returns the provided default if not found.
- `getOrFail(token)` — Retrieves a value or throws if not found.
- `keys()` — Iterates the stored tokens.
- `values()` — Iterates the stored values.
- `[Symbol.iterator]()` — Iterates over stored `[token, value]` entries.

## Further information

For further information refer to [`eridu-tech/execution-context`](/api/execution-context/) API docs.
