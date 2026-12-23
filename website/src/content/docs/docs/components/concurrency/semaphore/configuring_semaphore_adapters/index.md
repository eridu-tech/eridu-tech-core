---
title: "Configuring Semaphore adapters"
description: "To use the MemorySemaphoreAdapter you only need to create instance of it:"
sidebar:
    label: "Configuring adapters"
    order: 3
tags:
    - "semaphore"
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
        - "Semaphore"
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

## MemorySemaphoreAdapter

To use the `MemorySemaphoreAdapter` you only need to create instance of it:

```ts file=./samples/memory-semaphore.adapter.ts

```

You can also provide an `Map` that will be used for storing the data in memory:

```ts file=./samples/memory-semaphore-adapter-with-map.ts

```

> [!NOTE]
>
> `MemorySemaphoreAdapter` lets you test your app without external dependencies like `Redis`, ideal for local development, unit tests, integration tests and fast E2E test for the backend application.

> [!CAUTION]
>
> Note the `MemorySemaphoreAdapter` is limited to single process usage and cannot be shared across multiple servers or processes.

### Settings

To clean up expired semaphore keys, call `removeAllExpired` at a regular interval (for example, using a cron job):

```ts file=./samples/memory-semaphore-remove-all-expired.ts

```

> [!NOTE]
>
> To remove the semaphore map and all stored semaphore data, use `deInit` method:
>
> ```ts file=./samples/memory-semaphore-adapter-deinit.ts
>
> ```

## MongodbSemaphoreAdapter

To use the `MongodbSemaphoreAdapter`, you'll need to:

1. Install the required dependency: [`mongodb`](https://www.npmjs.com/package/mongodb) package.

### Setup

Connect to MongoDB:

```ts file=./samples/mongodb-semaphore-adapter-setup.ts

```

> [!NOTE]
>
> The `database` setting also accepts a [`TransactionContext`](/docs/components/foundation/transaction_context/transaction_context_usage/), which makes the adapter transaction aware. Adapters given the same instance share the same transaction when available.

### Usage

Create the adapter:

```ts file=./samples/mongodb-semaphore.adapter.ts

```

You can change the collection name:

```ts file=./samples/mongodb-semaphore-collection-name.ts

```

You can change the collection settings:

```ts file=./samples/mongodb-semaphore-collection-settings.ts

```

> [!NOTE]
>
> To remove the semaphore collection and all stored semaphore data, use `deInit` method:
>
> ```ts file=./samples/mongodb-semaphore-adapter-deinit.ts
>
> ```

> [!CAUTION]
>
> Note in order to use `MongodbSemaphoreAdapter` correctly, ensure you use a single, consistent database across all server instances or processes.

## RedisSemaphoreAdapter

To use the `RedisSemaphoreAdapter`, you'll need to:

1. Install the required dependency: [`ioredis`](https://www.npmjs.com/package/ioredis) package.

### Setup

Connect to Redis:

```ts file=./samples/redis-semaphore-adapter-setup.ts

```

### Usage

Create the adapter:

```ts file=./samples/redis-semaphore.adapter.ts

```

The adapter implements `IInitizable`: call `init()` once to register its Redis commands before the first operation.

The adapter accepts either a standalone ioredis `Redis` client or an ioredis `Cluster` client. Keys are wrapped in a Redis hash tag by default, so the state is stored in `{key}` and `{key}__limit` and both keys share one hash slot in a cluster. Pass `useShardingKey: false` to store the plain keys; a key that already contains a hash tag is not wrapped again.

> [!CAUTION]
>
> Note in order to use `RedisSemaphoreAdapter` correctly, ensure you use a single, consistent database across all server instances or processes.

## KyselySemaphoreAdapter

To use the `KyselySemaphoreAdapter`, you'll need to:

1. Use database provider that has support for transactions.
2. Install the required dependency: [`kysely`](https://www.npmjs.com/package/kysely) package.

### Setup

Create a function that creates the [`TransactionContext`](/docs/components/foundation/transaction_context/transaction_context_usage/) by wrapping a `Kysely` instance in a [`KyselyTransactionAdapter`](/docs/components/foundation/transaction_context/configuring_transaction_context_adapters/#kysely_transaction_adapter):

```ts file=./samples/kysely-semaphore-adapter-setup.ts

```

> [!NOTE]
>
> The `database` setting takes either a `Kysely` instance or an `ITransactionContext`. A plain `Kysely` instance is wrapped in a no-op transaction context, and passing a `TransactionContext` makes the adapter join its active transaction.

### With Sqlite

You will need to install [`better-sqlite3`](https://www.npmjs.com/package/better-sqlite3) package:

```ts file=./samples/kysely-semaphore-sqlite.ts

```

> [!CAUTION]
>
> Note using `KyselySemaphoreAdapter` with `sqlite` is limited to single server usage and cannot be shared across multiple servers but it can be shared between different processes. To use it correctly, ensure all process instances access the same persisted database.

### With Postgres

You will need to install [`pg`](https://www.npmjs.com/package/pg) package:

```ts file=./samples/kysely-semaphore-postgres.ts

```

`init()` creates a single `semaphore` table: `key`, `limit`, a JSON `slots` column (`{ id, expiration }[]`) and an `expiration` column that lets `removeAllExpired` work from an index instead of inspecting the JSON slots.

> [!CAUTION]
>
> Note in order to use `KyselySemaphoreAdapter` with `postgres` correctly, ensure you use a single, consistent database across all server instances. This means you can't use replication.

### Settings

To clean up expired semaphore keys, call `removeAllExpired` at a regular interval (for example, using a cron job):

```ts file=./samples/kysely-semaphore-remove-all-expired.ts

```

> [!NOTE]
>
> To remove the semaphore table and all stored semaphore data, use `deInit` method:
>
> ```ts file=./samples/kysely-semaphore-adapter-deinit.ts
>
> ```

## NoOpSemaphoreAdapter

The `NoOpSemaphoreAdapter` is a no-operation implementation, it performs no actions when called:

```ts file=./samples/no-op-semaphore.adapter.ts

```

> [!NOTE]
>
> The `NoOpSemaphoreAdapter` is useful when you want to mock out or disable your [`SemaphoreFactory`](https://eridu-tech.github.io/eridu-tech-core/classes/Semaphore.SemaphoreFactory.html) instance.

## ToSemaphoreAdapter

The `ToSemaphoreAdapter` exposes a shared lock adapter as a semaphore adapter by using the reader side of the shared lock:

```ts file=./samples/to-semaphore.adapter.ts

```

- The semaphore `slotId` is used as the reader `lockId`, and `limit` is forwarded to the wrapped [`ISharedLockAdapter`](https://eridu-tech.github.io/eridu-tech-core/types/SharedLock.ISharedLockAdapter.html).
- `forceReleaseAll` releases the entire shared lock.
- `getState` reports the reader semaphore, so a shared lock held by a writer is reported as `null`.

> [!NOTE]
>
> Use the `ToSemaphoreAdapter` when you want to reuse an existing [`ISharedLockAdapter`](https://eridu-tech.github.io/eridu-tech-core/types/SharedLock.ISharedLockAdapter.html) where an [`ISemaphoreAdapter`](https://eridu-tech.github.io/eridu-tech-core/types/Semaphore.ISemaphoreAdapter.html) is expected.

## Further information

For further information refer to [`eridu-tech/semaphore`](https://eridu-tech.github.io/eridu-tech-core/modules/Semaphore.html) API docs.
