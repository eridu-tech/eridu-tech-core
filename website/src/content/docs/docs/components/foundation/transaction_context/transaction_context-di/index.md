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

The [`ProxyTransactionContextResolver`](/api/transaction-context/core/classes/proxytransactioncontextresolver/) class creates an [`ITransactionContextResolver`](/docs/components/foundation/transaction_context/transaction_context_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback.

## Initial configuration

### 1. Create the dependency injection container

```ts file=./samples/container.ts

```

### 2. Register the provider

[`transactionContextResolverProvider`](/api/transaction-context/core/functions/transactioncontextresolverprovider/) registers a [`TransactionContextResolver`](/api/transaction-context/core/classes/transactioncontextresolver/) in the container and returns a `transactionContextResolver` token. The provider registers the resolver and initializes it after container initialization.

```ts file=./samples/register-transaction-context-resolver-provider.ts

```

### 3. Create the proxy

```ts file=./samples/transaction-context-resolver-di.ts

```

## Usage

The examples below are minimal. For full behavior and validation rules, see the [TransactionContext usage guide](/docs/components/foundation/transaction_context/transaction_context_usage/).

### 1. Using the default adapter

```ts file=./samples/transaction-context-resolver-di-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/transaction-context-resolver-di-specific-adapter.ts

```

## Further information

For further information refer to [`transaction-context`](/api/transaction-context/) API docs.
