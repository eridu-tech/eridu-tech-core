---
title: "Configuring RateLimiter adapters"
description: "To use the RedisRateLimiterAdapter, you'll need to:"
sidebar:
    label: "Configuring adapters"
    order: 3
tags:
    - "ratelimiter"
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
        - "RateLimiter"
        - "Configuring adapters"
        - "In-memory"
        - "Mongodb"
        - "Redis"
        - "Kysely"
        - "Sqlite"
        - "Postgres"
        - "NoOp"
---

Every rate-limiter adapter implements `removeByPrefix(prefix)`, which removes every entry whose key starts with the literal `prefix`; an empty prefix removes every entry. The memory, MongoDB, Redis, Kysely and no-op adapters all implement it.

Adapters that accept policies default to the `FIXED_WINDOW` rate-limiter policy and the `EXPONENTIAL` backoff policy.

## RedisRateLimiterAdapter

To use the `RedisRateLimiterAdapter`, you'll need to:

1. Install the required dependency: [`ioredis`](https://www.npmjs.com/package/ioredis) package.

### Setup

Connect to Redis:

```ts file=./samples/redis-rate-limiter-adapter-setup.ts

```

### Usage

Create the adapter:

```ts file=./samples/redis-rate-limiter-adapter.ts

```

The adapter implements `IInitizable`: call `init()` once to register its Redis commands before the first operation. Calling `init()` more than once is a no-op.

The adapter accepts either a standalone ioredis `Redis` client or an ioredis `Cluster` client. Keys are wrapped in a Redis hash tag by default, so `user` is stored as `{user}` and keys with the same name share one hash slot in a cluster. Pass `useShardingKey: false` to store the plain key; a key that already contains a hash tag is not wrapped again.

> [!NOTE]
>
> See the [`RedisRateLimiterAdapterSettings`](/api/rate-limiter/redis-rate-limiter-adapter/type-aliases/redisratelimiteradaptersettings/) API docs for the settings type signature and fields.

Redis expiry is relative to the Redis server's clock, so a Redis server clock ahead of the application clock no longer drops stored attempts and resets the limiter. The exponential, linear and polynomial backoff delays evaluated in Redis match their in-process counterparts.

`removeByPrefix()` delegates to `removeRedisKeysByPrefix` and respects `useShardingKey`.

### Configuring backoff policy

The `type` field is the only required field. All other fields are optional.

```ts file=./samples/redis-rate-limiter-backoff-policy.ts

```

The settings are the same as [backoff policies](/docs/components/utilities/backoff_policies/) settings.

Import backoff helpers and `BACKOFFS` from `eridu-tech/backoff-policies`. Contract types such as `BackoffPolicy` are exported from `eridu-tech/backoff-policies/contracts`.

### Configuring RateLimiter policy

The `type` field is the only required field. All other fields are optional.

```ts file=./samples/redis-rate-limiter-policy.ts

```

The settings are the same as [rate-limiter policies](/docs/components/reliability/rate-limiter/configuring_rate_limiter_policies/) settings.

## MemoryRateLimiterAdapter {#memory_rate_limiter_adapter}

The `MemoryRateLimiterAdapter` owns its storage, so it needs no external dependency:

```ts file=./samples/memory-rate-limiter-adapter.ts

```

> [!NOTE]
>
> `MemoryRateLimiterAdapter` lets you test your app without external dependencies like `Redis`, ideal for local development, unit tests, integration tests and fast E2E test for the backend application.

The adapter implements `IDeinitizable` and `IPrunable`: `deInit()` clears the stored state and `removeAllExpired` removes expired records synchronously. State lives in the current process, so it is shared neither between processes nor across restarts.

The memory adapter only accepts policy settings, so no storage wiring is needed. `IPrunable` (synchronous pruning) and `IAsyncPrunable` (asynchronous pruning) are exported from `eridu-tech/utilities/contracts`.

> [!NOTE]
>
> See the [`MemoryRateLimiterAdapterSettings`](/api/rate-limiter/memory-rate-limiter-adapter/type-aliases/memoryratelimiteradaptersettings/) API docs for the settings type signature, fields, and defaults.

### Configuring policies

```ts file=./samples/memory-rate-limiter-policy.ts

```

### Removing expired records

Call `removeAllExpired` at a regular interval (for example, using a cron job) to clean up expired rate-limiter records:

```ts file=./samples/memory-rate-limiter-remove-all-expired.ts

```

## MongodbRateLimiterAdapter {#mongodb_rate_limiter_adapter}

To use the `MongdobRateLimiter`, you'll need to:

1. Use a database provider that has support for transactions.
2. Install the required dependency: [`mongodb`](https://www.npmjs.com/package/mongodb) package.

### Setup

Connect to MongoDB and wrap the `Db` instance in a [`TransactionContext`](/docs/components/foundation/transaction_context/transaction_context_usage/) using a [`MongodbTransactionAdapter`](/docs/components/foundation/transaction_context/configuring_transaction_context_adapters/#mongodb_transaction_adapter):

```ts file=./samples/mongodb-rate-limiter-adapter-setup.ts

```

> [!NOTE]
>
> The `database` setting makes the adapter transaction aware. Adapters given the same instance share the same transaction when available.

### Usage

```ts file=./samples/mongodb-rate-limiter-adapter.ts

```

The adapter stores its state in the `rateLimiter` collection; change it with `collectionName` and pass MongoDB collection options with `collectionSettings`. Every operation is a single MongoDB call, and the adapter joins the ambient transaction of the given `database` instead of starting one.

> [!NOTE]
>
> See the [`MongodbRateLimiterSettings`](/api/rate-limiter/mongodb-rate-limiter-adapter/type-aliases/mongodbratelimitersettings/) API docs for the settings type signature and fields.

The adapter implements `IAsyncInitizable` and `IAsyncDeinitizable`. `init()` creates the unique `key` index and the TTL `expiration` index. MongoDB's `createIndex` is idempotent, so repeated calls are safe, while real failures (missing permissions, authentication errors or an existing index with conflicting options) reject the returned promise. `deInit()` drops only the collection, which also removes its indexes, and resolves even if the collection was never created.

## KyselyRateLimiterAdapter {#kysely_rate_limiter_adapter}

To use the `KyselyRateLimiterAdapter`, you'll need to:

1. Use a database provider that has support for transactions.
2. Install the required dependency: [`kysely`](https://www.npmjs.com/package/kysely) package.

### Setup

```ts file=./samples/kysely-rate-limiter-adapter-setup.ts

```

> [!NOTE]
>
> The `database` setting takes either a `Kysely` instance or an `ITransactionContext`. A plain `Kysely` instance is wrapped in a no-op transaction context, and passing a `TransactionContext` makes the adapter join its active transaction.

> [!NOTE]
>
> See the [`KyselyRateLimiterAdapterSettings`](/api/rate-limiter/kysely-rate-limiter-adapter/type-aliases/kyselyratelimiteradaptersettings/) API docs for the settings type signature and fields.

The adapter implements `IAsyncInitizable`, `IAsyncDeinitizable` and `IAsyncPrunable`: call `init()` once to create the `rateLimiter` table and its expiration index, `deInit()` to drop them, and `removeAllExpired` to delete expired entries. The schema DDL uses `IF NOT EXISTS` / `IF EXISTS`, so repeated `init()` and `deInit()` calls are no-ops, while real failures such as insufficient permissions or an unreachable database reject the returned promise.

> [!NOTE]
>
> See the [`IPrunable`](/api/utilities/contracts/type-aliases/iprunable/), [`IAsyncPrunable`](/api/utilities/contracts/type-aliases/iasyncprunable/), [`IInitizable`](/api/utilities/contracts/type-aliases/iinitizable/), [`IAsyncInitizable`](/api/utilities/contracts/type-aliases/iasyncinitizable/), [`IDeinitizable`](/api/utilities/contracts/type-aliases/ideinitizable/), and [`IAsyncDeinitizable`](/api/utilities/contracts/type-aliases/iasyncdeinitizable/) API docs for their contract type signatures and method signatures.

### With Sqlite

You will need to install [`better-sqlite3`](https://www.npmjs.com/package/better-sqlite3) package:

```ts file=./samples/kysely-rate-limiter-adapter-sqlite.ts

```

### With Postgres

You will need to install [`pg`](https://www.npmjs.com/package/pg) package:

```ts file=./samples/kysely-rate-limiter-adapter-postgres.ts

```

Type the database with `KyselyRateLimiterTables` (or the row type `KyselyRateLimiterEntryTable`) from `eridu-tech/rate-limiter/kysely-rate-limiter-adapter` to get full type safety on the `rateLimiter` table. Its `data` column stores JSON (`jsonb` on Postgres, `json` on SQLite).

### Removing expired records

```ts file=./samples/kysely-rate-limiter-remove-all-expired.ts

```

## NoOpRateLimiterAdapter

The `NoOpRateLimiterAdapter` is a no-operation implementation, it performs no actions when called:

```ts file=./samples/no-op-rate-limiter-adapter.ts

```

> [!NOTE]
>
> The `NoOpRateLimiterAdapter` is useful when you want to mock out or disable your [`RateLimiterFactory`](/api/rate-limiter/core/classes/ratelimiterfactory/) instance.

## Further information

For further information refer to [`eridu-tech/rate-limiter`](/api/rate-limiter/core/) API docs.
