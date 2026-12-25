---
title: "TransactionContext usage"
description: "The eridu-tech/transaction-context component lets you run code inside a database transaction and access the client that belongs to the current transacti..."
sidebar:
    label: "Usage"
    order: 1
tags:
    - "transactioncontext"
    - "usage"
    - "propagation"
    - "transactions"
seo:
    keywords:
        - "TransactionContext"
        - "Usage"
        - "Propagation"
        - "Transactions"
---

The `eridu-tech/transaction-context` component lets you run code inside a database transaction and access the client that belongs to the current transaction scope, without passing it around manually.

## Initial configuration

To begin using the `TransactionContext` class, you'll need to create and configure an instance:

### 1. Set up the Kysely database

```ts file=./samples/kysely-database.ts

```

### 2. Set up the execution context

Set up the execution context that tracks the active transaction across asynchronous scopes:

```ts file=./samples/execution-context.ts

```

### 3. Create the TransactionContext

Create a `TransactionContext` using the database and execution context:

```ts file=./samples/transaction-context-initial-config.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`TransactionContext`](/api/transaction-context/core/type-aliases/itransactioncontextsettings/) class.

## Transaction basics

### Running code in a transaction

You can run an invocable inside a transaction scope with `run()`. It takes a settings object whose `scope` is the invocable to run. When no transaction is active a new one is started, committed after the invocable succeeds, and the invocable's return value is returned:

```ts file=./samples/transaction-context-run.ts

```

`run()` and `runStream()` share the settings from `TransactionSettings`, and `TransactionContext` implements the `ITransactionRunner` contract exported from `eridu-tech/transaction-context/contracts`.

> [!NOTE]
>
> See the [`TransactionRunSettings`](/api/transaction-context/contracts/type-aliases/transactionrunsettings/), [`TransactionStreamSettings`](/api/transaction-context/contracts/type-aliases/transactionstreamsettings/), and [`TransactionSettings`](/api/transaction-context/contracts/type-aliases/transactionsettings/) API docs for their type signatures, fields, and defaults.

### Start hooks

`run()` and `runStream()` accept `beforeStart` and `afterStart` hooks. They run only when `REQUIRED` propagation starts a new transaction; when an active transaction is reused, or another propagation mode is used, they are skipped. For `runStream()`, they run when the stream is consumed and starts its own transaction.

Each `beforeStart` and `afterStart` setting accepts one or more hooks through `TransactionHooksInput`.

> [!NOTE]
>
> See the [`TransactionHooksInput`](/api/transaction-context/contracts/type-aliases/transactionhooksinput/) and [`ITransactionHookObject`](/api/transaction-context/contracts/type-aliases/itransactionhookobject/) API docs for the hook input type signatures and fields.

```ts file=./samples/transaction-context-before-start.ts

```

```ts file=./samples/transaction-context-after-start.ts

```

### Aborting a transaction

When the invocable throws, the transaction is aborted and the original error is re-thrown:

```ts file=./samples/transaction-context-abort.ts

```

### Inspecting the connection state

A transaction context exposes four read-only members describing the current scope, plus a fail-fast accessor for the transaction client. None of them performs I/O, so they are safe to read anywhere.

#### `client`

The base client that operates outside of any transaction. It comes straight from the adapter and never becomes transaction-scoped, so it is the same instance inside and outside a transaction.

Use it only for work that must stay **outside** the ambient transaction:

- schema and migration work,
- a repository that opts out of the caller's transaction.

```ts file=./samples/transaction-context-client.ts

```

> [!WARNING]
>
> Never use the base client for work that belongs to the transaction. It runs on a different connection than the open transaction, which means the work silently escapes the transaction and the two connections can deadlock against each other.

#### `transaction`

The active transaction-scoped client, or `null` when there is none.

Use it to get the transaction client explicitly and to handle the absence yourself. It never throws, so a `null` check is required; for the opposite behaviour use `getTransactionOrFail()`.

The value is scoped to the current call chain and to this context's `token`, so another `TransactionContext` with a different token sees `null` even while a transaction is active here.

```ts file=./samples/transaction-context-transaction.ts

```

#### `current`

The client for the current scope: the transaction-scoped client when a transaction is active, otherwise the base client. It is never `null`.

Prefer it in application and repository code, so that code takes part in the caller's transaction when there is one and falls back to the base client when there is none.

```ts file=./samples/transaction-context-current.ts

```

> [!NOTE]
>
> The type of `current` depends on the base client and transaction client types. When they are the same, as with `KyselyTransactionAdapter`, `current` is fully usable. When they differ, as with `MongodbTransactionAdapter`, only the members shared by both types are callable, so a MongoDB driver call cannot be made through `current`.
>
> In that case, read the `transaction` getter to obtain the `ClientSession` and pass it to the collection settings as `{ session }`. See the [`TransactionContext`](/api/transaction-context/core/classes/transactioncontext/) API docs for the `current` type signature.

#### `isInTransaction`

Whether a transaction is active in this context. Derived from `transaction`, so it is cheap to call anywhere.

Use it to decide, not to do: defer a side effect through `afterCommit()` or run it right away, guard transactional-only code, or narrow `current` when the two client types differ. It is always `false` for `TransactionContext.noOp()`.

```ts file=./samples/transaction-context-is-in-transaction.ts

```

#### `getTransactionOrFail()`

Returns the active transaction-scoped client, and throws a `MandatoryPropagationError` when no transaction is active. Calling it opts the surrounding code into `MANDATORY` propagation, which is the fail-fast counterpart of checking `transaction` for `null` yourself.

```ts file=./samples/transaction-context-get-transaction-or-fail.ts

```

In short: `client` opts out of the transaction, `current` opts in, `transaction` and `getTransactionOrFail()` require it, and `isInTransaction` asks whether there is one.

### Nesting runs

Nested `run()` calls reuse the transaction that is already active instead of starting a new one, so a single transaction spans the whole call chain:

```ts file=./samples/transaction-context-nested-run.ts

```

### Streaming inside a transaction

`runStream()` wraps an `AsyncIterable` in a transaction and returns a `ReadableStream` of the same values. Use it when the code that produces the values must run inside a transaction for the whole lifetime of the stream, such as reading a large result set or piping one to a response:

```ts file=./samples/transaction-context-run-stream.ts

```

The transaction starts when the stream is read, not when `runStream()` is called, so a stream that is never read never opens a transaction. A transaction started here is committed when the stream completes and aborted when the stream fails. Stopping early with `break` or `reader.cancel()` still completes the stream, so the transaction is committed with the values that were read.

The iterable runs while the stream is read, so it resolves the transaction through `current`, `transaction` and `getTransactionOrFail()` exactly like code inside `run()`.

## Patterns

### Propagation modes

`run()` and `runStream()` accept a propagation mode that decides how they behave in relation to an existing transaction:

- `REQUIRED` — joins the active transaction, or starts a new transaction when none is active
- `SUPPORTS` — joins the active transaction, or runs without a transaction when none is active
- `MANDATORY` — joins the active transaction, or throws `MandatoryPropagationError` when none is active
- `NEVER` — throws `NeverPropagationError` when a transaction is active, or runs without a transaction when none is active

`REQUIRED` is the default when no propagation mode is provided:

```ts file=./samples/transaction-context-propagation.ts

```

`runStream()` takes the same modes. Because a stream is lazy, its mode is resolved when the stream is read, so a failing `MANDATORY` or `NEVER` check errors on the first read:

```ts file=./samples/transaction-context-run-stream-propagation.ts

```

> [!NOTE]
>
> Here is a complete list of propagation modes for the [`TRANSACTION_PROPAGATION`](/api/transaction-context/contracts/variables/transaction_propagation/) constant.

### Lifecycle hooks

`TransactionContext` implements `ITransactionHooks`, exposing `beforeCommit()`, `afterCommit()`, `beforeAbort()` and `afterAbort()`. Each method registers an invocable to run at that phase and accepts optional `TransactionHookSettings`. Hooks registered for the same phase run in registration order, and they are attached to the transaction scope they were registered in.

On the commit path, hooks run in the order `beforeStart -> afterStart -> beforeCommit -> afterCommit`. On the abort path, they run in the order `beforeStart -> afterStart -> beforeAbort -> afterAbort`. Hooks are attached to the transaction scope they were registered in, so commit hooks are discarded when it aborts and abort hooks are discarded when it commits.

`afterCommit()` is useful for side effects that must not happen when the transaction is rolled back, such as sending emails or publishing events:

```ts file=./samples/transaction-context-after-commit.ts

```

`beforeCommit()` runs before the active transaction commits:

```ts file=./samples/transaction-context-before-commit.ts

```

`beforeAbort()` runs before the active transaction aborts:

```ts file=./samples/transaction-context-before-abort.ts

```

`afterAbort()` runs after the active transaction aborts:

```ts file=./samples/transaction-context-after-abort.ts

```

### Hooks without a transaction

When no transaction is active, every hook method decides what to do based on the `runIfNoTransaction` setting:

> [!NOTE]
>
> See the [`TransactionHookSettings`](/api/transaction-context/contracts/type-aliases/transactionhooksettings/) API docs for the setting type signature and default.

```ts file=./samples/transaction-context-after-commit-no-transaction.ts

```

### Non-transactional contexts

You can create a context that never uses transactions with `TransactionContext.noOp()`. This is useful when a component expects a transaction context, but the underlying storage cannot support transactions:

```ts file=./samples/transaction-context-no-op.ts

```

> [!NOTE]
>
> With a no-op context, `run()` invokes its invocable directly and `runStream()` yields the values of the iterable without a transaction, `isInTransaction` is always `false`, `transaction` is always `null`, and `getTransactionOrFail()` always throws a `MandatoryPropagationError`. Hook methods follow the no-transaction behaviour: they run immediately unless `runIfNoTransaction` is `false`.

### Multiple databases

The transaction context resolver implements `ITransactionHooks` and uses `MultiTransactionHooks` to fan out `beforeCommit()`, `afterCommit()`, `beforeAbort()` and `afterAbort()` hooks to every configured transaction context, so a single consumer stays transaction-aware across every database a project uses, for example PostgreSQL and SQLite at the same time:

```ts file=./samples/multi-transaction-hooks.ts

```

> [!NOTE]
>
> The hook is registered on every wrapped context that currently has an active transaction, and therefore runs once per transaction that reaches the requested phase. When none of the wrapped contexts is in a transaction, the hook runs immediately unless `runIfNoTransaction` is `false`.

## Further information

For further information refer to [`transaction-context`](/api/transaction-context/) API docs.
