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

## MemoryLockAdapter

To use the `MemoryLockAdapter` you only need to create instance of it:

```ts file=./samples/memory-lock.adapter.ts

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

### Usage

Create the adapter:

```ts file=./samples/mongodb-lock.adapter.ts

```

You can change the collection name:

```ts file=./samples/mongodb-lock-collection-name.ts

```

You can change the collection settings:

```ts file=./samples/mongodb-lock-collection-settings.ts

```

> [!NOTE]
>
> To remove the lock collection and all stored lock data, use `deInit` method:
>
> ```ts file=./samples/mongodb-lock-adapter-deinit.ts
>
> ```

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

Create the adapter:

```ts file=./samples/redis-lock.adapter.ts

```

The adapter implements `IInitizable`: call `init()` once to register its Redis commands before the first operation.

The adapter accepts either a standalone ioredis `Redis` client or an ioredis `Cluster` client. Keys are wrapped in a Redis hash tag by default, so `lock` is stored as `{lock}` and keys with the same name share one hash slot in a cluster. Pass `useShardingKey: false` to store the plain key; a key that already contains a hash tag is not wrapped again.

> [!CAUTION]
>
> Note in order to use `RedisLockAdapter` correctly, ensure you use a single, consistent database across all server instances or processes.

## KyselyLockAdapter

To use the `KyselyLockAdapter`, you'll need to:

1. Use database provider that has support for transactions.
2. Install the required dependency: [`kysely`](https://www.npmjs.com/package/kysely) package.

### Setup

Create a function that creates the [`TransactionContext`](/docs/components/foundation/transaction_context/transaction_context_usage/) by wrapping a `Kysely` instance in a [`KyselyTransactionAdapter`](/docs/components/foundation/transaction_context/configuring_transaction_context_adapters/#kysely_transaction_adapter):

```ts file=./samples/kysely-lock-adapter-setup.ts

```

> [!NOTE]
>
> The `database` setting takes either a `Kysely` instance or an `ITransactionContext`. A plain `Kysely` instance is wrapped in a no-op transaction context, and passing a `TransactionContext` makes the adapter join its active transaction.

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

```ts file=./samples/no-op-lock.adapter.ts

```

> [!NOTE]
>
> The `NoOpLockAdapter` is useful when you want to mock out or disable your [`LockFactory`](https://eridu-tech.github.io/eridu-tech-core/classes/Lock.LockFactory.html) instance.

## ToLockAdapter

The `ToLockAdapter` exposes a shared lock adapter as a lock adapter by using the writer side of the shared lock:

```ts file=./samples/to-lock.adapter.ts

```

- `acquire`, `release` and `refresh` map to `acquireWriter`, `releaseWriter` and `refreshWriter` of the wrapped [`ISharedLockAdapter`](https://eridu-tech.github.io/eridu-tech-core/types/SharedLock.ISharedLockAdapter.html).
- `forceRelease` releases the entire shared lock.
- `getState` reports the writer lock, so a shared lock held only by readers is reported as `null`.

> [!NOTE]
>
> Use the `ToLockAdapter` when you want to reuse an existing [`ISharedLockAdapter`](https://eridu-tech.github.io/eridu-tech-core/types/SharedLock.ISharedLockAdapter.html) where an [`ILockAdapter`](https://eridu-tech.github.io/eridu-tech-core/types/Lock.ILockAdapter.html) is expected.

## Further information

For further information refer to [`eridu-tech/lock`](https://eridu-tech.github.io/eridu-tech-core/modules/Lock.html) API docs.
