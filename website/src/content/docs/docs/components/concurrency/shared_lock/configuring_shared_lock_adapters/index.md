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

`MemorySharedLockAdapter` implements `IAsyncPrunable` (from `eridu-tech/utilities/contracts`). To clean up expired shared-lock keys, call `removeAllExpired` at a regular interval (for example, using a cron job):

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

> [!NOTE]
>
> See the [`MongodbSharedLockAdapterSettings`](/api/shared-lock/mongodb-shared-lock-adapter/type-aliases/mongodbsharedlockadaptersettings/) API docs for the settings type signature and fields.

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

`removeByPrefix(prefix)` removes every shared-lock document whose key starts with `prefix`.

> [!NOTE]
>
> `init()` creates the collection indexes and is idempotent. Real schema failures (missing permissions, authentication errors, conflicting index options) reject the returned promise instead of being ignored.
>
> To remove the shared-lock collection and all stored shared-lock data, use `deInit` method. It only drops the collection (which also removes its indexes) and still resolves when the collection was never created:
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

`RedisSharedLockAdapter` takes the client as its `database` setting. It implements `IInitizable`: call `init()` once to register its Redis commands before the first operation; calling `init()` more than once is a no-op.

> [!NOTE]
>
> See the [`RedisSharedLockAdapterSettings`](/api/shared-lock/redis-shared-lock-adapter/type-aliases/redissharedlockadaptersettings/) API docs for the settings type signature and fields.

The adapter accepts either a standalone ioredis `Redis` client or an ioredis `Cluster` client. Keys are wrapped in a Redis hash tag by default, so the state is stored in `{key}__writer`, `{key}__reader` and `{key}__reader__limit` and all keys share one hash slot in a cluster. Pass `useShardingKey: false` to store the plain keys; a key that already contains a hash tag is not wrapped again.

The writer lock stores `{ owner, expiration }` as JSON. Expirations are unix timestamps in milliseconds paired with relative Redis key TTLs, so clock drift between the application and Redis does not expire state early. Reader semaphore keys receive a TTL, an expired writer lock no longer blocks readers, and expired-only reader slots no longer block writers, matching `MemorySharedLockAdapter`.

`removeByPrefix(prefix)` respects `useShardingKey` when removing keys.

> [!CAUTION]
>
> Note in order to use `RedisSharedLockAdapter` correctly, ensure you use a single, consistent database across all server instances or processes.

## KyselySharedLockAdapter

To use the `KyselySharedLockAdapter`, you'll need to:

1. Use a database supported by `Kysely` (the adapter has been tested with `sqlite` and `postgres`).
2. Install the required dependency: [`kysely`](https://www.npmjs.com/package/kysely) package.

### Setup

The `KyselySharedLockAdapter` takes a transaction-aware `database` setting that accepts either a `Kysely` instance or an `ITransactionContext`. Passing a plain `Kysely` instance wraps it in a no-op transaction context. To make the adapter transaction aware, create a [`TransactionContext`](/docs/components/foundation/transaction_context/transaction_context_usage/) by wrapping a `Kysely` instance in a [`KyselyTransactionAdapter`](/docs/components/foundation/transaction_context/configuring_transaction_context_adapters/#kysely_transaction_adapter):

> [!NOTE]
>
> See the [`KyselySharedLockAdapterSettings`](/api/shared-lock/kysely-shared-lock-adapter/type-aliases/kyselysharedlockadaptersettings/) API docs for the settings type signature and fields.

```ts file=./samples/kysely-shared-lock-adapter-setup.ts

```

> [!NOTE]
>
> When passing a `TransactionContext`, adapters given the same instance share the same transaction when available.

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

`init()` creates a single `sharedLock` table, which is the only key in `KyselySharedLockTables`: `key`, a JSON `writerLock` column (`KyselyWriterLockEntry`, `{ owner, expiration }` or null), a JSON `readerSemaphore` column (`KyselyReaderSemaphoreEntry`, `{ limit, slots }` using `KyselyReaderSemaphoreSlotEntry`) and an `expiration` column (`double precision` on `postgres`, `real` on `sqlite`, or null). The `expiration` column holds the writer expiration while a writer holds the lock, the latest unexpired reader slot expiration while readers hold it, a past timestamp when no slot is held anymore and `null` when the state never expires. Releasing a writer or forcing a release deletes the row. Writer and reader acquisitions serialize on the same row, so every operation is a single SQL statement.

> [!CAUTION]
>
> Note in order to use `KyselySharedLockAdapter` with `postgres` correctly, ensure you use a single, consistent database across all server instances. This means you can't use replication.

### Settings

`KyselySharedLockAdapter` implements `IAsyncPrunable` (from `eridu-tech/utilities/contracts`). `removeAllExpired()` deletes the rows whose `expiration` is in the past using the `sharedLock_expiration` index instead of inspecting the JSON columns. Call it at a regular interval (for example, using a cron job):

```ts file=./samples/kysely-shared-lock-remove-all-expired.ts

```

To remove the shared-lock table and all stored shared-lock data, use `deInit` method:

```ts file=./samples/kysely-shared-lock-adapter-deinit.ts

```

> [!NOTE]
>
> `init()` and `deInit()` create and drop the table and index with `IF NOT EXISTS` / `IF EXISTS`, so repeated calls are no-ops while real failures (insufficient permissions, unreachable database, invalid column types) reject the returned promise. On `sqlite` and `postgres`, `deInit()` drops the `sharedLock_expiration` index without the MySQL-only `ON` clause.

## NoOpSharedLockAdapter

The `NoOpSharedLockAdapter` is a no-operation implementation, it performs no actions when called:

```ts file=./samples/no-op-shared-lock-adapter.ts

```

> [!NOTE]
>
> The `NoOpSharedLockAdapter` is useful when you want to mock out or disable your [`SharedLockFactory`](/api/shared-lock/core/classes/sharedlockfactory/) instance.

## Removing stored entries

Every adapter implements `removeByPrefix(prefix)` from [`ISharedLockAdapter`](/api/shared-lock/contracts/type-aliases/isharedlockadapter/). It removes every entry whose key starts with the literal `prefix`; an empty prefix removes every entry. `RedisSharedLockAdapter` respects `useShardingKey` when removing keys.

```ts file=./samples/shared-lock-remove-by-prefix.ts

```

`SharedLockFactory.clear()` delegates to `removeByPrefix("")` to remove every entry managed by its adapter.

## Further information

For further information refer to [`eridu-tech/shared-lock`](/api/shared-lock/core/) API docs.
