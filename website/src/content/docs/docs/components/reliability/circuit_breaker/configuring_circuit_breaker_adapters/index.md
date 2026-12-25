---
title: "Configuring CircuitBreaker adapters"
description: "To use the RedisCircuitBreakerAdapter, you'll need to:"
sidebar:
    label: "Configuring adapters"
    order: 3
tags:
    - "circuitbreaker"
    - "configuring-adapters"
    - "in-memory"
    - "mongodb"
    - "redis"
    - "kysely"
    - "sqlite"
    - "postgres"
    - "noop"
seo:
    keywords:
        - "CircuitBreaker"
        - "Configuring adapters"
        - "In-memory"
        - "Mongodb"
        - "Redis"
        - "Kysely"
        - "Sqlite"
        - "Postgres"
        - "NoOp"
---

Each adapter also provides a DI provider function; see [DI integration](/docs/components/reliability/circuit_breaker/circuit_breaker-di/#provider_functions). Every adapter implements `removeByPrefix(prefix)`; the Redis adapter respects `useShardingKey` when matching keys.

## RedisCircuitBreakerAdapter

To use the `RedisCircuitBreakerAdapter`, you'll need to:

1. Install the required dependency: [`ioredis`](https://www.npmjs.com/package/ioredis) package.

### Setup

Connect to Redis:

```ts file=./samples/redis-circuit-breaker-adapter-setup.ts

```

### Usage

Create the adapter:

```ts file=./samples/redis-circuit-breaker-adapter.ts

```

The adapter implements `IInitizable`: call `init()` once to register its Redis commands before the first operation. Calling `init()` more than once is a no-op.

The adapter accepts either a standalone ioredis `Redis` client or an ioredis `Cluster` client. Keys are wrapped in a Redis hash tag by default, so `user` is stored as `{user}` and keys with the same name share one hash slot in a cluster. Pass `useShardingKey: false` to store the plain key; a key that already contains a hash tag is not wrapped again.

> [!NOTE]
>
> See the [`RedisCircuitBreakerAdapterSettings`](/api/circuit-breaker/redis-circuit-breaker-adapter/type-aliases/rediscircuitbreakeradaptersettings/) API docs for the settings type signature and fields.

### Configuring backoff policy

The `type` field is the only required field. All other fields are optional.

```ts file=./samples/redis-circuit-breaker-backoff-policy.ts

```

The settings are the same as [backoff policies](/docs/components/utilities/backoff_policies/) settings. Exponential, linear and polynomial backoff delays evaluated in Redis match their in-process counterparts.

### Configuring CircuitBreaker policy

The `type` field is the only required field. All other fields are optional.

```ts file=./samples/redis-circuit-breaker-policy.ts

```

The settings are the same as [circuit-breaker policies](/docs/components/reliability/circuit_breaker/configuring_circuit_breaker_policies/) settings.

## MemoryCircuitBreakerAdapter {#memory_circuit_breaker_adapter}

The `MemoryCircuitBreakerAdapter` owns its storage, so it needs no external dependency:

```ts file=./samples/memory-circuit-breaker-adapter.ts

```

> [!NOTE]
>
> `MemoryCircuitBreakerAdapter` lets you test your app without external dependencies like `Redis`, ideal for local development, unit tests, integration tests and fast E2E test for the backend application.

The memory adapter only takes policy settings, so no storage wiring is needed. The adapter implements `IDeinitizable`: call the synchronous `deInit()` to clear the stored state. State lives in the current process, so it is shared neither between processes nor across restarts.

> [!NOTE]
>
> See the [`MemoryCircuitBreakerAdapterSettings`](/api/circuit-breaker/memory-circuit-breaker-adapter/type-aliases/memorycircuitbreakeradaptersettings/) API docs for the settings type signature, fields, and defaults.

### Configuring policies

```ts file=./samples/memory-circuit-breaker-policy.ts

```

## MongodbCircuitBreakerAdapter {#mongodb_circuit_breaker_adapter}

To use the `MongodbCircuitBreakerAdapter`, you'll need to:

1. Use a database provider that has support for transactions.
2. Install the required dependency: [`mongodb`](https://www.npmjs.com/package/mongodb) package.

### Setup

Connect to MongoDB and wrap the `Db` instance in a [`TransactionContext`](/docs/components/foundation/transaction_context/transaction_context_usage/) using a [`MongodbTransactionAdapter`](/docs/components/foundation/transaction_context/configuring_transaction_context_adapters/#mongodb_transaction_adapter):

```ts file=./samples/mongodb-circuit-breaker-adapter-setup.ts

```

> [!NOTE]
>
> The `database` setting makes the adapter transaction aware. Adapters given the same instance share the same transaction when available.

### Usage

```ts file=./samples/mongodb-circuit-breaker-adapter.ts

```

The adapter stores its state in the `circuitBreaker` collection; change it with `collectionName` and pass `collectionSettings` to forward MongoDB collection options. It applies the configured `backoffPolicy` and `circuitBreakerPolicy` internally. The adapter implements `IAsyncInitizable` and `IAsyncDeinitizable`: call `init()` once to create the unique `key` index, and `deInit()` to drop the collection.

> [!NOTE]
>
> See the [`MongodbCircuitBreakerAdapterSettings`](/api/circuit-breaker/mongodb-circuit-breaker-adapter/type-aliases/mongodbcircuitbreakeradaptersettings/) API docs for the settings type signature and fields.

`init()` is idempotent because `createIndex` is a no-op when the same index exists, while permission, authentication and conflicting-index failures reject the returned promise. `deInit()` drops only the collection, resolves when the collection was never created, and rejects on real failures. Every operation is a single MongoDB call, and the adapter joins the ambient transaction of the given `database` instead of starting one.

## KyselyCircuitBreakerAdapter {#kysely_circuit_breaker_adapter}

To use the `KyselyCircuitBreakerAdapter`, you'll need to:

1. Use a database provider that has support for transactions.
2. Install the required dependency: [`kysely`](https://www.npmjs.com/package/kysely) package.

### Setup

```ts file=./samples/kysely-circuit-breaker-adapter-setup.ts

```

> [!NOTE]
>
> The `database` setting takes either a `Kysely` instance or an `ITransactionContext`. A plain `Kysely` instance is wrapped in a no-op transaction context, and passing a `TransactionContext` makes the adapter join its active transaction.

> [!NOTE]
>
> See the [`KyselyCircuitBreakerAdapterSettings`](/api/circuit-breaker/kysely-circuit-breaker-adapter/type-aliases/kyselycircuitbreakeradaptersettings/) API docs for the settings type signature and fields.

The adapter applies the configured `backoffPolicy` and `circuitBreakerPolicy` internally. It implements `IAsyncInitizable` and `IAsyncDeinitizable`: call `init()` once to create the `circuitBreaker` table, and `deInit()` to remove it. The schema DDL uses `IF NOT EXISTS` / `IF EXISTS`, so repeated `init()` and `deInit()` calls are no-ops, while real failures such as insufficient permissions, an unreachable database or invalid column types reject the returned promise. Every operation is a single `insert ... on conflict ... returning` statement and never starts a transaction of its own; it joins the ambient transaction of the given `database`. The adapter has been tested with `sqlite` and `postgres`.

### With Sqlite

You will need to install [`better-sqlite3`](https://www.npmjs.com/package/better-sqlite3) package:

```ts file=./samples/kysely-circuit-breaker-adapter-sqlite.ts

```

### With Postgres

You will need to install [`pg`](https://www.npmjs.com/package/pg) package:

```ts file=./samples/kysely-circuit-breaker-adapter-postgres.ts

```

Type the database with `KyselyCircuitBreakerTables` from `eridu-tech/circuit-breaker/kysely-circuit-breaker-adapter` to get full type safety on the `circuitBreaker` table.

## NoOpCircuitBreakerAdapter

The `NoOpCircuitBreakerAdapter` is a no-operation implementation, it performs no actions when called:

```ts file=./samples/no-op-circuit-breaker-adapter.ts

```

> [!NOTE]
>
> The `NoOpCircuitBreakerAdapter` is useful when you want to mock out or disable your [`CircuitBreakerFactory`](/api/circuit-breaker/core/classes/circuitbreakerfactory/) instance.

## Further information

For further information refer to [`eridu-tech/circuit-breaker`](/api/circuit-breaker/core/) API docs.
