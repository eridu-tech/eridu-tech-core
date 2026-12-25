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

```ts file=./samples/memory-semaphore-adapter.ts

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

`MemorySemaphoreAdapter` implements `IAsyncPrunable` from `eridu-tech/utilities/contracts`, so `removeAllExpired` is asynchronous.

> [!NOTE]
>
> See the [`IAsyncPrunable`](/api/utilities/contracts/type-aliases/iasyncprunable/) API docs for the contract type signature and method signature.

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

> [!NOTE]
>
> See the [`MongodbSemaphoreAdapterSettings`](/api/semaphore/mongodb-semaphore-adapter/type-aliases/mongodbsemaphoreadaptersettings/) API docs for the settings type signature and fields.

### Usage

Create the adapter:

```ts file=./samples/mongodb-semaphore-adapter.ts

```

You can change the collection name:

```ts file=./samples/mongodb-semaphore-collection-name.ts

```

You can change the collection settings:

```ts file=./samples/mongodb-semaphore-collection-settings.ts

```

`init()` creates the unique `key` index and the TTL index on `expiration`. Repeated `init()` calls are no-ops, while real failures (such as missing permissions or conflicting index options) reject the returned promise. `deInit()` drops the whole collection, which also removes its indexes, and still resolves when the collection was never created.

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

```ts file=./samples/redis-semaphore-adapter.ts

```

The adapter implements `IInitizable`: call `init()` once to register its Redis commands before the first operation. Calling `init()` more than once is a no-op.

The adapter accepts either a standalone ioredis `Redis` client or an ioredis `Cluster` client. Keys are wrapped in a Redis hash tag by default, so the state is stored in `{key}` and `{key}__limit` and both keys share one hash slot in a cluster. Pass `useShardingKey: false` to store the plain keys; a key that already contains a hash tag is not wrapped again. `removeByPrefix` respects `useShardingKey`.

> [!NOTE]
>
> See the [`RedisSemaphoreAdapterSettings`](/api/semaphore/redis-semaphore-adapter/type-aliases/redissemaphoreadaptersettings/) API docs for the settings type signature and fields.

Expirations are stored as Unix timestamps in milliseconds and the key TTLs are relative, so clock drift between the application and the Redis server does not expire state early. The semaphore keys receive a TTL based on the latest slot expiration. Once every slot has been released or has expired, the next acquire resets the limit, matching `MemorySemaphoreAdapter`.

> [!CAUTION]
>
> Note in order to use `RedisSemaphoreAdapter` correctly, ensure you use a single, consistent database across all server instances or processes.

## KyselySemaphoreAdapter

To use the `KyselySemaphoreAdapter`, you'll need to:

1. Install the required dependency: [`kysely`](https://www.npmjs.com/package/kysely) package.
2. Use a `Kysely` instance or a `TransactionContext` wrapping it.

### Setup

The `database` setting takes either a `Kysely` instance or an `ITransactionContext`. A plain `Kysely` instance is wrapped in a no-op transaction context, so a single-database setup does not need to build a `TransactionContext`. Passing a `TransactionContext` makes the adapter join its active transaction.

> [!NOTE]
>
> See the [`KyselySemaphoreAdapterSettings`](/api/semaphore/kysely-semaphore-adapter/type-aliases/kyselysemaphoreadaptersettings/) API docs for the settings type signature and fields.

To make the adapter transaction aware, create a [`TransactionContext`](/docs/components/foundation/transaction_context/transaction_context_usage/) by wrapping the `Kysely` instance in a [`KyselyTransactionAdapter`](/docs/components/foundation/transaction_context/configuring_transaction_context_adapters/#kysely_transaction_adapter):

```ts file=./samples/kysely-semaphore-adapter-setup.ts

```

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

`init()` creates a single `semaphore` table with `key`, `limit`, a JSON `slots` column (`{ id, expiration }[]`), an `expiration` column (`double precision` on postgres, `real` on sqlite, nullable) and the `semaphore_expiration` index. The `expiration` column mirrors the MongoDB adapter's `expiration` field: it holds the latest acquired slot expiration while at least one slot is held, a past timestamp when no slot is held anymore, and `null` when one of the slots never expires. `removeAllExpired` deletes semaphores whose `expiration` is in the past using this index instead of inspecting the JSON slots.

Every adapter operation is a single atomic SQL statement (`INSERT ... ON CONFLICT DO UPDATE` or `UPDATE ... RETURNING`), so no transaction or read-modify-write round trip is needed.

`init()` and `deInit()` create and drop the table and index with `IF NOT EXISTS` / `IF EXISTS`. Repeated `init()` and `deInit()` calls are no-ops, while real failures (such as insufficient permissions, unreachable database or invalid column types) reject the returned promise. `deInit()` drops the `semaphore_expiration` index and the `semaphore` table.

> [!CAUTION]
>
> Note in order to use `KyselySemaphoreAdapter` with `postgres` correctly, ensure you use a single, consistent database across all server instances. This means you can't use replication.

### Settings

`KyselySemaphoreAdapter` implements `IAsyncPrunable` from `eridu-tech/utilities/contracts`, so `removeAllExpired` is asynchronous.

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

```ts file=./samples/no-op-semaphore-adapter.ts

```

> [!NOTE]
>
> The `NoOpSemaphoreAdapter` is useful when you want to mock out or disable your [`SemaphoreFactory`](/api/semaphore/core/classes/semaphorefactory/) instance.

## ToSemaphoreAdapter

The `ToSemaphoreAdapter` exposes a shared lock adapter as a semaphore adapter by using the reader side of the shared lock:

```ts file=./samples/to-semaphore-adapter.ts

```

- The semaphore `slotId` is used as the reader `lockId`, and `limit` is forwarded to the wrapped [`ISharedLockAdapter`](/api/shared-lock/contracts/type-aliases/isharedlockadapter/).
- `forceReleaseAll` releases the entire shared lock.
- `getState` reports the reader semaphore, so a shared lock held by a writer is reported as `null`.
- `removeByPrefix` is forwarded to the wrapped `ISharedLockAdapter`.

> [!NOTE]
>
> Use the `ToSemaphoreAdapter` when you want to reuse an existing [`ISharedLockAdapter`](/api/shared-lock/contracts/type-aliases/isharedlockadapter/) where an [`ISemaphoreAdapter`](/api/semaphore/contracts/type-aliases/isemaphoreadapter/) is expected.

## Removing semaphores by prefix

Every `ISemaphoreAdapter` implements `removeByPrefix(prefix)`, which removes every entry whose key starts with the literal `prefix`. An empty prefix removes every entry. For example, `await adapter.removeByPrefix("jobs:")` removes every key starting with `jobs:` and `await adapter.removeByPrefix("")` removes all entries.

- `MemorySemaphoreAdapter`, `MongodbSemaphoreAdapter` and `KyselySemaphoreAdapter` implement the prefix match directly.
- `RedisSemaphoreAdapter` removes the matching Redis keys and respects the `useShardingKey` setting.
- `NoOpSemaphoreAdapter` performs no action.
- `ToSemaphoreAdapter` forwards `removeByPrefix` to the wrapped shared lock adapter.
- The [`withSemaphorePrefix`](/docs/components/concurrency/semaphore/semaphore_plugin/) plugin applies its configured prefix to `removeByPrefix` calls.

## Further information

Each adapter is also available as a DI provider function; see [DI integration](/docs/components/concurrency/semaphore/semaphore_di/#provider-functions).

For further information refer to [`eridu-tech/semaphore`](/api/semaphore/core/) API docs.
