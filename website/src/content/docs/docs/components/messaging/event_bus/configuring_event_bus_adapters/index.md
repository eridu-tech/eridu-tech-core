---
title: "Configuring EventBus adapters"
description: "To use the MemoryEventBusAdapter you only need to create instance of it."
sidebar:
    label: "Configuring adapters"
    order: 3
tags:
    - "event-bus"
    - "configuring-adapters"
    - "in-memory"
    - "mongodb"
    - "postgres"
    - "redis"
    - "noop"
seo:
    keywords:
        - "Event-bus"
        - "Configuring adapters"
        - "In-memory"
        - "Mongodb"
        - "Postgres"
        - "Redis"
        - "NoOp"
---

## MemoryEventBusAdapter

To use the `MemoryEventBusAdapter` you only need to create instance of it.

```ts file=./samples/memory-event-bus-adapter.ts

```

You can also provide an `EventEmitter` that will be used for dispatching the events in memory:

```ts file=./samples/memory-event-bus-adapter-with-emitter.ts

```

Pass any [`ITransactionHooks`](/api/transaction-context/contracts/type-aliases/itransactionhooks/) (like a [`TransactionContext`](/docs/components/foundation/transaction_context/transaction_context_usage/), [`MultiTransactionHooks`](/docs/components/foundation/transaction_context/transaction_context_usage/)) as the `transactionHooks` setting to make the adapter transaction aware. Events dispatch immediately outside a transaction, and inside transaction events dispatch after commit:

```ts file=./samples/transaction-context.ts

```

```ts file=./samples/memory-event-bus-adapter-transaction-aware.ts

```

> [!NOTE]
>
> `MemoryEventBusAdapter` lets you test your app without external dependencies like `Redis`, ideal for local development, unit tests, integration tests and fast E2E test for the backend application.

## RedisEventBusAdapter

To use the `RedisEventBusAdapter`, you'll need to:

1. Install the required dependency: [`ioredis`](https://www.npmjs.com/package/ioredis) package:
2. Provide a string serializer ([`ISerde`](/docs/components/foundation/serde/)):

- We recommend using `SuperJsonSerdeAdapter` for this purpose

```ts file=./samples/redis-event-bus-adapter.ts

```

The adapter accepts either a standalone ioredis `Redis` client or an ioredis `Cluster` client. Channel names are wrapped in a Redis hash tag by default, so `event` is published and subscribed as `{event}`, and a cluster client uses sharded pub/sub (`SPUBLISH`/`SSUBSCRIBE`) on those channels. Pass `useShardingKey: false` to use the plain channel name; a channel name that already contains a hash tag is not wrapped again.

Listener lifecycle is tracked per event: `addListener` subscribes only when the first listener for an event is added, and `removeListener` unsubscribes only when the last listener for that event is removed, so removing one listener keeps the remaining listeners active. Each Redis message invokes each registered listener once.

Pass any [`ITransactionHooks`](/api/transaction-context/contracts/type-aliases/itransactionhooks/) (like a [`TransactionContext`](/docs/components/foundation/transaction_context/transaction_context_usage/), [`MultiTransactionHooks`](/docs/components/foundation/transaction_context/transaction_context_usage/)) as the `transactionHooks` setting to make the adapter transaction aware. Events dispatch immediately outside a transaction, and inside transaction events dispatch after commit:

```ts file=./samples/redis-event-bus-adapter-transaction-aware.ts

```

## MongodbEventBusAdapter

To use the `MongodbEventBusAdapter`, you'll need to:

1. Use a MongoDB replica set, change streams are not available on a standalone server.
2. Install the required dependency: [`mongodb`](https://www.npmjs.com/package/mongodb) package.
3. Provide a string serializer ([`ISerde`](/docs/components/foundation/serde/)). We recommend using `SuperJsonSerdeAdapter` for this purpose.

```ts file=./samples/mongodb-event-bus-adapter.ts

```

Dispatched events are inserted into the `eventBus` collection (change it with `collectionName`) as documents containing `eventName`, serialized `eventData`, and `sendAt`, and every adapter watching the same database and collection receives them through a change stream. Use `collectionSettings` and `changeStreamSettings` to configure the collection and change stream. The adapter implements `IAsyncInitizable` and `IAsyncDeinitizable`: call `init()` once to create the `sendAt` TTL index, and `deInit()` to stop consuming the change stream and remove its listeners. `init()` is idempotent when the same index exists, and real index failures (missing permissions, authentication errors, or an existing index with conflicting options such as a different `unique` or `expireAfterSeconds`) reject the returned promise instead of being ignored. Cleanup failures from `deInit()` are propagated the same way.

The `database` setting is transaction aware: pass a `TransactionContext` to insert dispatched events inside the active transaction. A `transactionHooks` setting can also be supplied to defer dispatching until the active transaction commits; events dispatch immediately outside a transaction. The `expireAfterSeconds` setting controls how long event documents are kept before MongoDB deletes them (default `TimeSpan.fromSeconds(0)`).

## PostgresEventBusAdapter

To use the `PostgresEventBusAdapter`, you'll need to:

1. Install the required dependency: [`pg`](https://www.npmjs.com/package/pg) package.
2. Provide a string serializer ([`ISerde`](/docs/components/foundation/serde/)). We recommend using `SuperJsonSerdeAdapter` for this purpose.

```ts file=./samples/postgres-event-bus-adapter.ts

```

The adapter uses a single `LISTEN`/`NOTIFY` channel regardless of how many events are used. `channelName` defaults to `eridu_tech_event_bus`, and the channel identifier is escaped before it is interpolated into the `LISTEN`/`UNLISTEN` statements, so names with spaces, quotes, dots, or mixed case are valid. It starts listening when the first listener is added and stops when the last one is removed; removing one of several listeners keeps the channel subscribed for the remaining listeners. Every notification carries the event name next to the event payload, and payloads are serialized with `serde` and published through the parameterized `pg_notify($1, $2)` call, so any UTF-8 event name — including empty or very long names — can be used without hashing or truncation.

Pass any [`ITransactionHooks`](/api/transaction-context/contracts/type-aliases/itransactionhooks/) (like a [`TransactionContext`](/docs/components/foundation/transaction_context/transaction_context_usage/), [`MultiTransactionHooks`](/docs/components/foundation/transaction_context/transaction_context_usage/)) as the `transactionHooks` setting to defer dispatching until the active transaction commits. Events dispatch immediately outside a transaction.

### Hashing the channel name

PostgreSQL identifiers are limited to 63 bytes. Pass a `hash` function to map a long or dynamic `channelName` onto a short identifier; it defaults to the identity function. Hashing applies only to the single channel identifier; event names are carried inside the notification payload and are never hashed.

```ts file=./samples/postgres-event-bus-adapter-hash.ts

```

## NoOpEventBusAdapter

The `NoOpEventBusAdapter` is a no-operation implementation, it performs no actions when called.

```ts file=./samples/no-op-event-bus-adapter.ts

```

> [!NOTE]
>
> The `NoOpEventBusAdapter` is useful when you want to mock out or disable your [`EventBus`](/api/event-bus/core/classes/eventbus/) class.

## Execution context propagation

Every built-in adapter accepts an optional `executionContext` setting (defaults to an `ExecutionContext` backed by `NoOpExecutionContextAdapter`). At dispatch time the adapter serializes the serializable execution-context entries and restores them inside the listener callback scope, so listeners observe values stored under serializable tokens during dispatch. Non-serializable tokens are not propagated. For Redis, PostgreSQL, and MongoDB, entries travel through the adapter's `serde`, so both the dispatching and listening sides must register the same serializable tokens with their serde (for example through `makeSerializableFactory`):

```ts file=./samples/execution-context-propagation.ts

```

## Further information

For further information refer to [`event-bus`](/api/event-bus/) API docs.
