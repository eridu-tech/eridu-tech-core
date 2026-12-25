---
title: "Configuring Lock adapters"
description: "To use the MemoryLockAdapter you only need to create instance of it:"
sidebar:
    label: "Configuring adapters"
    order: 3
tags:
    - "lock"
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
        - "Lock"
        - "Configuring adapters"
        - "In-memory"
        - "Mongodb"
        - "Redis"
        - "Kysely"
        - "Sqlite"
        - "Postgres"
        - "Sqlite"
        - "NoOp"
---

All lock adapters implement `removeByPrefix(prefix)`, which removes every entry whose key starts with the literal `prefix`; an empty prefix removes every entry.

## MemoryLockAdapter

To use the `MemoryLockAdapter` you only need to create instance of it:

```ts file=./samples/memory-lock-adapter.ts

```

You can also provide an `Map` that will be used for storing the data in memory:

```ts file=./samples/memory-lock-adapter-with-map.ts

```

> [!NOTE]
>
> `MemoryLockAdapter` lets you test your app without external dependencies like `Redis`, ideal for local development, unit tests, integration tests and fast E2E test for the backend application.

> [!CAUTION]
>
> Note the `MemoryLockAdapter` is limited to single process usage and cannot be shared across multiple servers or processes.

### Settings

`MemoryLockAdapter` implements `IAsyncPrunable` from `eridu-tech/utilities/contracts`, so `removeAllExpired` is asynchronous.

> [!NOTE]
>
> See the [`IAsyncPrunable`](/api/utilities/contracts/type-aliases/iasyncprunable/) API docs for the contract type signature and method signature.

To clean up expired lock keys, call `removeAllExpired` at a regular interval (for example, using a cron job):

```ts file=./samples/memory-lock-remove-all-expired.ts

```

> [!NOTE]
>
> To remove the lock map and all stored lock data, use `deInit` method:
>
> ```ts file=./samples/memory-lock-adapter-deinit.ts
>
> ```

## MongodbLockAdapter

To use the `MongodbLockAdapter`, you'll need to:

1. Install the required dependency: [`mongodb`](https://www.npmjs.com/package/mongodb) package.

### Setup

Connect to MongoDB:

```ts file=./samples/mongodb-lock-adapter-setup.ts

```

> [!NOTE]
>
> The `database` setting also accepts a [`TransactionContext`](/docs/components/foundation/transaction_context/transaction_context_usage/), which makes the adapter transaction aware. Adapters given the same instance share the same transaction when available.

> [!NOTE]
>
> See the [`MongodbLockAdapterSettings`](/api/lock/mongodb-lock-adapter/type-aliases/mongodblockadaptersettings/) API docs for the settings type signature and fields.

### Usage

Create the adapter:

```ts file=./samples/mongodb-lock-adapter.ts

```

You can change the collection name:

```ts file=./samples/mongodb-lock-collection-name.ts

```

You can change the collection settings:

```ts file=./samples/mongodb-lock-collection-settings.ts

```

`init()` creates the unique `key` index and the `expiration` TTL index. `createIndex` is a no-op when the same index already exists, so `init()` can be called repeatedly; real failures (missing permissions, authentication errors or an existing index with conflicting options such as a different `unique` or `expireAfterSeconds` setting) reject the returned promise.

> [!NOTE]
>
> To remove the lock collection and all stored lock data, use `deInit` method:
>
> ```ts file=./samples/mongodb-lock-adapter-deinit.ts
>
> ```
>
> `deInit` drops the collection, which also removes its indexes, and still resolves when the collection was never created.

> [!CAUTION]
>
> Note in order to use `MongodbLockAdapter` correctly, ensure you use a single, consistent database across all server instances or processes.

## RedisLockAdapter

To use the `RedisLockAdapter`, you'll need to:

1. Install the required dependency: [`ioredis`](https://www.npmjs.com/package/ioredis) package.

### Setup

Connect to Redis:

```ts file=./samples/redis-lock-adapter-setup.ts

```

### Usage

Create the adapter, passing the client as the `database` setting:

> [!NOTE]
>
> See the [`RedisLockAdapterSettings`](/api/lock/redis-lock-adapter/type-aliases/redislockadaptersettings/) API docs for the settings type signature and fields.

```ts file=./samples/redis-lock-adapter.ts

```

The adapter implements `IInitizable`: call `init()` once to register its Redis commands before the first operation. Calling `init()` more than once is a no-op.

The adapter accepts either a standalone ioredis `Redis` client or an ioredis `Cluster` client. Keys are wrapped in a Redis hash tag by default, so `lock` is stored as `{lock}` and keys with the same name share one hash slot in a cluster. Pass `useShardingKey: false` to store the plain key; a key that already contains a hash tag is not wrapped again.

Each lock is stored as JSON `{ owner, expiration }`, where `expiration` is a Unix timestamp in milliseconds. Expirations are compared as timestamps and the key TTL is relative, so clock drift between the application and the Redis server does not expire a lock early. Re-acquiring a lock you already own updates its stored expiration, and `getState` reads the expiration from the stored state.

`removeByPrefix` removes keys with `removeRedisKeysByPrefix` and respects `useShardingKey`.

> [!CAUTION]
>
> Note in order to use `RedisLockAdapter` correctly, ensure you use a single, consistent database across all server instances or processes.

## KyselyLockAdapter

To use the `KyselyLockAdapter`, you'll need to:

1. Install the required dependency: [`kysely`](https://www.npmjs.com/package/kysely) package.

### Setup

Pass a `Kysely` instance as the `database` setting. To make the adapter transaction aware, wrap the `Kysely` instance in a [`TransactionContext`](/docs/components/foundation/transaction_context/transaction_context_usage/) using a [`KyselyTransactionAdapter`](/docs/components/foundation/transaction_context/configuring_transaction_context_adapters/#kysely_transaction_adapter):

```ts file=./samples/kysely-lock-adapter-setup.ts

```

> [!NOTE]
>
> The `database` setting takes either a `Kysely` instance or an `ITransactionContext`. A plain `Kysely` instance is wrapped in a no-op transaction context, and passing a `TransactionContext` makes the adapter join its active transaction.

> [!NOTE]
>
> See the [`KyselyLockAdapterSettings`](/api/lock/kysely-lock-adapter/type-aliases/kyselylockadaptersettings/) API docs for the settings type signature and fields.

### With Sqlite

You will need to install [`better-sqlite3`](https://www.npmjs.com/package/better-sqlite3) package:

```ts file=./samples/kysely-lock-sqlite.ts

```

> [!CAUTION]
>
> Note using `KyselyLockAdapter` with `sqlite` is limited to single server usage and cannot be shared across multiple servers but it can be shared between different processes. To use it correctly, ensure all process instances access the same persisted database.

### With Postgres

You will need to install [`pg`](https://www.npmjs.com/package/pg) package:

```ts file=./samples/kysely-lock-postgres.ts

```

> [!CAUTION]
>
> Note in order to use `KyselyLockAdapter` with `postgres` correctly, ensure you use a single, consistent database across all server instances. This means you can't use replication.

### Settings

`KyselyLockAdapter` implements `IAsyncPrunable` from `eridu-tech/utilities/contracts`, so `removeAllExpired` is asynchronous.

`init()` creates the `lock` table and `lock_expiration` index with `IF NOT EXISTS`, and `deInit()` drops them with `IF EXISTS` (valid on `sqlite` and `postgres`). Repeated `init()` and `deInit()` calls are no-ops, while real failures (insufficient permissions, an unreachable database or invalid column types) reject the returned promise instead of being ignored.

To clean up expired lock keys, call `removeAllExpired` at a regular interval (for example, using a cron job):

```ts file=./samples/kysely-lock-remove-all-expired.ts

```

> [!NOTE]
>
> To remove the lock table and all stored lock data, use `deInit` method:
>
> ```ts file=./samples/kysely-lock-adapter-deinit.ts
>
> ```

## NoOpLockAdapter

The `NoOpLockAdapter` is a no-operation implementation, it performs no actions when called:

```ts file=./samples/no-op-lock-adapter.ts

```

> [!NOTE]
>
> The `NoOpLockAdapter` is useful when you want to mock out or disable your [`LockFactory`](/api/lock/core/classes/lockfactory/) instance. Its `removeByPrefix` method is a no-op like the rest of its methods.

## ToLockAdapter

The `ToLockAdapter` exposes a shared lock adapter as a lock adapter by using the writer side of the shared lock:

```ts file=./samples/to-lock-adapter.ts

```

- `acquire`, `release` and `refresh` map to `acquireWriter`, `releaseWriter` and `refreshWriter` of the wrapped [`ISharedLockAdapter`](/api/shared-lock/contracts/type-aliases/isharedlockadapter/).
- `forceRelease` releases the entire shared lock.
- `getState` reports the writer lock, so a shared lock held only by readers is reported as `null`.
- `removeByPrefix` removes the matching entries from the wrapped shared lock adapter.

> [!NOTE]
>
> Use the `ToLockAdapter` when you want to reuse an existing [`ISharedLockAdapter`](/api/shared-lock/contracts/type-aliases/isharedlockadapter/) where an [`ILockAdapter`](/api/lock/contracts/type-aliases/ilockadapter/) is expected.

## Further information

For further information refer to [`eridu-tech/lock`](/api/lock/core/) API docs.
