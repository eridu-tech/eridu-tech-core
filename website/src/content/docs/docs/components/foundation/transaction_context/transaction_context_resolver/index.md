---
title: "TransactionContextResolver"
description: "The TransactionContextResolver creates a transaction context for each configured adapter. Use it to run work with a default transaction adapter or selec..."
sidebar:
    label: "Resolver classes"
    order: 5
tags:
    - "transactioncontext"
    - "resolvers"
seo:
    keywords:
        - "TransactionContext"
        - "Resolvers"
---

The `TransactionContextResolver` creates a transaction context for each configured adapter. Use it to run work with a default transaction adapter or select a specific adapter at runtime.

## Initial configuration

Set up the SQLite and MongoDB databases and their transaction adapters, then register them with the resolver and call `init()`. Initialization creates a transaction context for each configured adapter.

#### 1. Set up the SQLite database

```ts file=./samples/sqlite-database.ts

```

#### 2. Create the SQLite transaction adapter

```ts file=./samples/sqlite-transaction-adapter.ts

```

#### 3. Set up the MongoDB database

```ts file=./samples/mongodb-database.ts

```

#### 4. Create the MongoDB transaction adapter

```ts file=./samples/mongodb-transaction-adapter.ts

```

#### 5. Configure the transaction context resolver

```ts file=./samples/transaction-context-resolver-initial-config.ts

```

## Usage

`use()` returns an `ITransactionRunner` exposing `run()` and `runStream()`.

### 1. Using the default adapter

```ts file=./samples/transaction-context-resolver-default-adapter.ts

```

> [!CAUTION]
>
> If no default adapter is configured and none is specified in `use()`, an error is thrown.

### 2. Specifying an adapter explicitly

```ts file=./samples/transaction-context-resolver-specific-adapter.ts

```

> [!CAUTION]
>
> If you specify an adapter that is not configured, an error is thrown. Call `init()` before `use()`; otherwise, no configured adapter is available yet.

### Registering hooks

The resolver implements `ITransactionHooks`, so `beforeCommit()`, `afterCommit()`, `beforeAbort()` and `afterAbort()` are available directly on it. Each method accepts an invocable and optional `TransactionHookSettings`.

If none of the configured transaction contexts has an active transaction, the hook runs immediately by default. Otherwise, it is scheduled with each active transaction context and runs at the requested phase for that transaction. Use `runIfNoTransaction: false` to discard the hook when no transaction is active. Call `init()` before registering hooks so the resolver has created its transaction contexts.

## Further information

For further information refer to [`eridu-tech/transaction-context`](/api/transaction-context/core/) API docs.
