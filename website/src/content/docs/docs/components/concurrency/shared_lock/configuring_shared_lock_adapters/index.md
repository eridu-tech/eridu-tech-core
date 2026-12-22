---
title: "Configuring SharedLock adapters"
description: "To use the MemorySharedLockAdapter you only need to create instance of it:"
sidebar:
    label: "Configuring adapters"
    order: 3
tags:
    - "sharedlock"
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
        - "SharedLock"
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

## MemorySharedLockAdapter

To use the `MemorySharedLockAdapter` you only need to create instance of it:

```ts file=./samples/memory-shared-lock-adapter.ts

```

You can also provide an `Map` that will be used for storing the data in memory:

```ts file=./samples/memory-shared-lock-adapter-with-map.ts

```

> [!NOTE]
>
> `MemorySharedLockAdapter` lets you test your app without external dependencies like `Redis`, ideal for local development, unit tests, integration tests and fast E2E test for the backend application.

> [!CAUTION]
>
> Note the `MemorySharedLockAdapter` is limited to single process usage and cannot be shared across multiple servers or processes.

### Settings

To clean up expired shared-lock keys, call `removeAllExpired` at a regular interval (for example, using a cron job):

```ts file=./samples/memory-shared-lock-remove-all-expired.ts

```

To remove the shared-lock map and all stored shared-lock data, use `deInit` method:

```ts file=./samples/memory-shared-lock-adapter-deinit.ts

```

## MongodbSharedLockAdapter

To use the `MongodbSharedLockAdapter`, you'll need to:

1. Install the required dependency: [`mongodb`](https://www.npmjs.com/package/mongodb) package.

### Setup

Connect to MongoDB:

```ts file=./samples/mongodb-shared-lock-adapter-setup.ts

```

> [!NOTE]
>
> The `database` setting also accepts a [`TransactionContext`](/docs/components/foundation/transaction_context/transaction_context_usage/), which makes the adapter transaction aware. Adapters given the same instance share the same transaction when available.

### Usage

Create the adapter:

```ts file=./samples/mongodb-shared-lock-adapter.ts

```

You can change the collection name:

```ts file=./samples/mongodb-shared-lock-collection-name.ts

```

You can change the collection settings:

```ts file=./samples/mongodb-shared-lock-collection-settings.ts

```

> [!NOTE]
>
> To remove the shared-lock collection and all stored shared-lock data, use `deInit` method:
>
> ```ts file=./samples/mongodb-shared-lock-adapter-deinit.ts
>
> ```

> [!CAUTION]
>
> Note in order to use `MongodbSharedLockAdapter` correctly, ensure you use a single, consistent database across all server instances or processes.

## RedisSharedLockAdapter

To use the `RedisSharedLockAdapter`, you'll need to:

1. Install the required dependency: [`ioredis`](https://www.npmjs.com/package/ioredis) package.

### Setup

Connect to Redis:

```ts file=./samples/redis-shared-lock-adapter-setup.ts

```

### Usage

Create the adapter:

```ts file=./samples/redis-shared-lock-adapter.ts

```

The adapter implements `IInitizable`: call `init()` once to register its Redis commands before the first operation.

The adapter accepts either a standalone ioredis `Redis` client or an ioredis `Cluster` client. Keys are wrapped in a Redis hash tag by default, so the state is stored in `{key}__writer`, `{key}__reader` and `{key}__reader__limit` and all keys share one hash slot in a cluster. Pass `useShardingKey: false` to store the plain keys; a key that already contains a hash tag is not wrapped again.

> [!CAUTION]
>
> Note in order to use `RedisSharedLockAdapter` correctly, ensure you use a single, consistent database across all server instances or processes.

## KyselySharedLockAdapter

To use the `KyselySharedLockAdapter`, you'll need to:

1. Use database provider that has support for transactions.
2. Install the required dependency: [`kysely`](https://www.npmjs.com/package/kysely) package.

### Setup

Create a function that creates the [`TransactionContext`](/docs/components/foundation/transaction_context/transaction_context_usage/) by wrapping a `Kysely` instance in a [`KyselyTransactionAdapter`](/docs/components/foundation/transaction_context/configuring_transaction_context_adapters/#kysely_transaction_adapter):

```ts file=./samples/kysely-shared-lock-adapter-setup.ts

```

> [!NOTE]
>
> The `database` setting takes either a `Kysely` instance or an `ITransactionContext`. A plain `Kysely` instance is wrapped in a no-op transaction context, and passing a `TransactionContext` makes the adapter join its active transaction.

### With Sqlite

You will need to install [`better-sqlite3`](https://www.npmjs.com/package/better-sqlite3) package:

```ts file=./samples/kysely-shared-lock-sqlite.ts

```

> [!CAUTION]
>
> Note using `KyselySharedLockAdapter` with `sqlite` is limited to single server usage and cannot be shared across multiple servers but it can be shared between different processes. To use it correctly, ensure all process instances access the same persisted database.

### With Postgres

You will need to install [`pg`](https://www.npmjs.com/package/pg) package:

```ts file=./samples/kysely-shared-lock-postgres.ts

```

`init()` creates a single `sharedLock` table: `key`, a JSON `writerLock` column (`{ owner, expiration }` or null), a JSON `readerSemaphore` column (`{ limit, slots }` or null) and an `expiration` column that lets `removeAllExpired` work from an index instead of inspecting the JSON columns. Writer and reader acquisitions serialize on the same row, so every operation is a single SQL statement.

> [!CAUTION]
>
> Note in order to use `KyselySharedLockAdapter` with `postgres` correctly, ensure you use a single, consistent database across all server instances. This means you can't use replication.

### Settings

To clean up expired shared-lock keys, call `removeAllExpired` at a regular interval (for example, using a cron job):

```ts file=./samples/kysely-shared-lock-remove-all-expired.ts

```

To remove the shared-lock table and all stored shared-lock data, use `deInit` method:

```ts file=./samples/kysely-shared-lock-adapter-deinit.ts

```

## NoOpSharedLockAdapter

The `NoOpSharedLockAdapter` is a no-operation implementation, it performs no actions when called:

```ts file=./samples/no-op-shared-lock-adapter.ts

```

> [!NOTE]
>
> The `NoOpSharedLockAdapter` is useful when you want to mock out or disable your [`SharedLockFactory`](https://eridu-tech.github.io/eridu-tech-core/classes/SharedLock.SharedLockFactory.html) instance.

## Further information

For further information refer to [`eridu-tech/shared-lock`](https://eridu-tech.github.io/eridu-tech-core/modules/SharedLock.html) API docs.
