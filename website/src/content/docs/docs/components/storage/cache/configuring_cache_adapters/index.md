---
title: "Configuring Cache adapters"
description: "To use the MemoryCacheAdapter you only need to create instance of it:"
sidebar:
    label: "Configuring adapters"
    order: 3
tags:
    - "cache"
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
        - "Cache"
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

## MemoryCacheAdapter

To use the `MemoryCacheAdapter` you only need to create instance of it:

```ts file=./samples/memory-cache-adapter.ts

```

You can also provide an `Map` that will be used for storing the data in memory:

```ts file=./samples/memory-cache-adapter-with-map.ts

```

> [!NOTE]
>
> `MemoryCacheAdapter` lets you test your app without external dependencies like `Redis`, ideal for local development, unit tests, integration tests and fast E2E test for the backend application.

### Settings

To clean up expired cache keys, call `removeAllExpired` at a regular interval (for example, using a cron job):

```ts file=./samples/memory-cache-remove-all-expired.ts

```

> [!NOTE]
>
> Note `removeAllExpired` must be called to remove expired data that is no longer being used.

> [!NOTE]
>
> To remove the cache map and all stored cache data, use `deInit` method:
>
> ```ts file=./samples/memory-cache-adapter-deinit.ts
>
> ```

## MongodbCacheAdapter

To use the `MongodbCacheAdapter`, you'll need to:

1. Install the required dependency: [`mongodb`](https://www.npmjs.com/package/mongodb) package.
2. Provide a string serializer ([`ISerde`](/docs/components/foundation/serde/)). We recommend using `SuperJsonSerdeAdapter` for this purpose.

### Setup

Connect to MongoDB and create the string serializer:

```ts file=./samples/mongodb-cache-adapter-setup.ts

```

> [!NOTE]
>
> The `database` setting also accepts a [`TransactionContext`](/docs/components/foundation/transaction_context/transaction_context_usage/), which makes the adapter transaction aware. Adapters given the same instance share the same transaction when available.

### Usage

Create the adapter:

```ts file=./samples/mongodb-cache-adapter-init.ts

```

You can change the collection name:

```ts file=./samples/mongodb-cache-collection-name.ts

```

You can change the collection settings:

```ts file=./samples/mongodb-cache-collection-settings.ts

```

> [!NOTE]
>
> To remove the cache collection and all stored cache data, use `deInit` method:
>
> ```ts file=./samples/mongodb-cache-adapter-deinit.ts
>
> ```
>
> `init()` and `deInit()` surface real MongoDB failures (missing permissions, authentication errors, conflicting index options) instead of hiding them. Dropping a collection removes its indexes, and a missing collection is treated as already removed.

## RedisCacheAdapter

To use the `RedisCacheAdapter`, you'll need to:

1. Install the required dependency: [`ioredis`](https://www.npmjs.com/package/ioredis) package.
2. Provide a string serializer ([`ISerde`](/docs/components/foundation/serde/)). We recommend using `SuperJsonSerdeAdapter` for this purpose.

### Setup

Connect to Redis and create the string serializer:

```ts file=./samples/redis-cache-adapter-setup.ts

```

### Usage

Create the adapter:

```ts file=./samples/redis-cache-adapter.ts

```

## KyselyCacheAdapter

To use the `KyselyCacheAdapter`, you'll need to:

1. Install the required dependency: [`kysely`](https://www.npmjs.com/package/kysely) package.
2. Provide a string serializer ([`ISerde`](/docs/components/foundation/serde/)). We recommend using `SuperJsonSerdeAdapter` for this purpose.
3. Provide a `database` setting: either a `Kysely` instance or a [`TransactionContext`](/docs/components/foundation/transaction_context/transaction_context_usage/) that wraps one. A `Kysely` instance is enough for single-database setups; pass a `TransactionContext` to join the ambient transaction.

### Setup

Create the string serializer ([`ISerde`](/docs/components/foundation/serde/)) and, optionally, a [`TransactionContext`](/docs/components/foundation/transaction_context/transaction_context_usage/) by wrapping a `Kysely` instance in a [`KyselyTransactionAdapter`](/docs/components/foundation/transaction_context/configuring_transaction_context_adapters/#kysely_transaction_adapter):

```ts file=./samples/kysely-cache-adapter-setup.ts

```

> [!NOTE]
>
> When `database` is a `Kysely` instance the adapter is not transaction aware. Pass a `TransactionContext` instead to make the adapter join its ambient transaction.

### Usage with Sqlite

You will need to install [`better-sqlite3`](https://www.npmjs.com/package/better-sqlite3) package:

```ts file=./samples/kysely-cache-sqlite.ts

```

### Usage with Postgres

You will need to install [`pg`](https://www.npmjs.com/package/pg) package:

```ts file=./samples/kysely-cache-postgres.ts

```

### Usage with other databases

Note [`kysely`](https://www.npmjs.com/package/kysely) has support for multiple [databases](https://github.com/kysely-org/awesome-kyselytab=readme-ov-file#dialects).

> [!CAUTION]
>
> `KyselyCacheAdapter` uses `RETURNING` clauses, which MySQL does not support. Use SQLite, Postgres or another dialect that supports them.

### Settings

To clean up expired cache keys, call `removeAllExpired` at a regular interval (for example, using a cron job):

```ts file=./samples/kysely-cache-remove-all-expired.ts

```

> [!NOTE]
>
> To remove the cache table and all stored cache data, use `deInit` method:
>
> ```ts file=./samples/kysely-cache-adapter-deinit.ts
>
> ```
>
> `init()` and `deInit()` use `CREATE TABLE/INDEX IF NOT EXISTS` and `DROP TABLE/INDEX IF EXISTS`, so repeated calls are no-ops while real failures reject the returned promise. MySQL is not supported for these schema calls because it lacks `CREATE INDEX IF NOT EXISTS` and `DROP INDEX IF EXISTS`.

## NoOpCacheAdapter

The `NoOpCacheAdapter` is a no-operation implementation, it performs no actions when called:

```ts file=./samples/no-op-cache-adapter.ts

```

> [!NOTE]
>
> The `NoOpCacheAdapter` is useful when you want to mock out or disable your [`Cache`](https://eridu-tech.github.io/eridu-tech-core/classes/Cache.Cache.html) class instance.

> [!NOTE]
>
> Note `NoOpCacheAdapter` always returns `null` when retrieving items and resolves without doing anything when storing or removing them.

## Further information

For further information refer to [`eridu-tech/cache`](https://eridu-tech.github.io/eridu-tech-core/modules/Cache.html) API docs.
