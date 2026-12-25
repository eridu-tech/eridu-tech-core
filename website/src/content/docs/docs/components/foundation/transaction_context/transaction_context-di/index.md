---
title: "DI Integration"
description: "The ProxyTransactionContextResolver class provides an ITransactionContextResolver whose underlying resolver is obtained through a caller-provided get ca..."
sidebar:
    label: "DI integration"
    order: 6
tags:
    - "transactioncontext"
    - "di"
    - "dependency-injection"
seo:
    title: "TransactionContext DI Integration"
    keywords:
        - "TransactionContext"
        - "DI"
        - "Dependency injection"
---

The `ProxyTransactionContextResolver` class provides an [`ITransactionContextResolver`](/docs/components/foundation/transaction_context/transaction_context_resolver/) whose underlying resolver is obtained through a caller-provided `get` callback. It is exported from `eridu-tech/transaction-context`, and its settings build on `ProxyResolverSettings` from `eridu-tech/utilities/contracts`, so any container or resolution mechanism can supply the resolver.

> [!NOTE]
>
> See the [`ProxyTransactionContextResolverSettings`](/api/transaction-context/core/type-aliases/proxytransactioncontextresolversettings/) API docs for the settings type signature.

The proxy supports the `ITransactionContextResolver` and `ITransactionHooks` operations. `use` returns a transaction runner that resolves the resolver through the `get` callback for each operation. `run` and `runStream` delegate to the default adapter's transaction runner, with `runStream` returning the resulting `ReadableStream`. The hook methods (`beforeCommit`, `afterCommit`, `beforeAbort`, and `afterAbort`) resolve the resolver through the `get` callback and delegate the call to it.

> [!NOTE]
>
> See the [`ITransactionContextResolver`](/api/transaction-context/contracts/type-aliases/itransactioncontextresolver/) and [`ITransactionHooks`](/api/transaction-context/contracts/type-aliases/itransactionhooks/) API docs for the complete list of operations and method signatures.

The proxy resolves the resolver lazily on each operation, so initialize the resolver before using it.

## Initial configuration

Set up the MongoDB and SQLite databases and transaction adapters. Create the container, register the MongoDB adapter as primary (default) and the SQLite adapter as secondary, initialize the resolver from its `onAfterInit` hook, and wrap it with `ProxyTransactionContextResolver`:

#### 1. Set up the MongoDB database

```ts file=./samples/mongodb-database.ts

```

#### 2. Create the MongoDB transaction adapter

```ts file=./samples/mongodb-transaction-adapter.ts

```

#### 3. Set up the SQLite database

```ts file=./samples/sqlite-database.ts

```

#### 4. Create the SQLite transaction adapter

```ts file=./samples/sqlite-transaction-adapter.ts

```

#### 5. Create the dependency injection container

```ts file=./samples/container.ts

```

#### 6. Register and initialize the transaction context resolver

```ts file=./samples/transaction-context-resolver-di.ts

```

## Usage

### 1. Using the default adapter

```ts file=./samples/transaction-context-resolver-di-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/transaction-context-resolver-di-specific-adapter.ts

```

## Provider functions

The transaction-context component exports DI provider functions for the resolver and each adapter:

- `transactionContextResolverProvider` — exported from `eridu-tech/transaction-context`; registers the `transactionContextResolver` token and initializes the resolver after the container initializes.
- `kyselyTransactionProvider` — exported from `eridu-tech/transaction-context/kysely-transaction-adapter`; registers the `kyselyTransaction` token.
- `mongodbTransactionProvider` — exported from `eridu-tech/transaction-context/mongodb-transaction-adapter`; registers the `mongodbTransaction` token.
- `mongodbTransactionBundleProvider` — exported from `eridu-tech/transaction-context/mongodb-transaction-bundle-provider`; registers the `mongodbDb` and `mongodbTransaction` tokens.
- `noOpTransactionProvider` — exported from `eridu-tech/transaction-context/no-op-transaction-adapter`; registers the `noOpTransaction` token.
- `postgresTransactionBundleProvider` — exported from `eridu-tech/transaction-context/postgres-transaction-bundle-provider`; registers the `postgresKysley` and `kyselyTransaction` tokens.
- `sqliteTransactionBundleProvider` — exported from `eridu-tech/transaction-context/sqlite-transaction-bundle-provider`; registers the `sqliteKysley` and `kyselyTransaction` tokens.

Provider settings take DI tokens for dependent services, such as the execution context, adapters, databases and clients.

## Further information

For further information refer to [`eridu-tech/transaction-context`](/api/transaction-context/core/) API docs.
