---
"eridu-tech": minor
---

Rework the transaction-context contracts around settings objects and add lifecycle hooks.

- `ITransactionRunner.run()` now takes `TransactionRunSettings` (`{ scope, propagation?, beforeStart?, afterStart? }`) instead of an invocable plus an optional propagation argument.
- `ITransactionRunner.runStream()` now takes `TransactionStreamSettings` (`{ iterable, propagation?, beforeStart?, afterStart? }`).
- `TransactionSettings` is the shared shape for both. `beforeStart` and `afterStart` accept one or more hooks (`TransactionHooksInput`), where a hook is either a plain invocable or an `ITransactionHookObject` (`{ hook, runIfNoTransaction? }`).
- `ITransactionHooks` exposes `beforeCommit()`, `afterCommit()`, `beforeAbort()`, and `afterAbort()`. `TransactionContext`, `MultiTransactionHooks`, `TransactionContextResolver`, and the DI proxies implement them.
- `AfterCommitSettings` is renamed to `TransactionHookSettings`; `TransactionHook`, `ITransactionHookObject`, and `TransactionHooksInput` are new exported types.
- Hooks registered for the same phase run in registration order. When no transaction is active, `runIfNoTransaction` (default `true`) decides whether the hook runs immediately or is discarded.
- `beforeStart` and `afterStart` only run when `REQUIRED` propagation starts a new transaction. When an active transaction is reused, or another propagation mode is used, they are skipped. For `runStream()`, they run when the stream is consumed and starts its own transaction.
- A `REQUIRED`-propagation stream now commits when the consumer stops reading early.
- New middlewares: `withBeforeCommitFactory`, `withBeforeAbortFactory`, and `withAfterAbortFactory`; `withAfterCommitFactory` now accepts `TransactionHookSettings`.

## Hooks

### `beforeStart`

Runs before the transaction starts.

```ts
await transactionContext.run({
    beforeStart: () => metrics.start(),
    scope: async () => {
        await repository.save(entity);
    },
});
```

### `afterStart`

Runs after the transaction starts.

```ts
await transactionContext.run({
    afterStart: () => metrics.markStarted(),
    scope: async () => {
        await repository.save(entity);
    },
});
```

### `beforeCommit`

Runs before the active transaction commits.

```ts
await transactionContext.run({
    scope: async () => {
        await transactionContext.beforeCommit(() => metrics.beforeCommit());
        await repository.save(entity);
    },
});
```

### `afterCommit`

Runs after the active transaction commits.

```ts
await transactionContext.run({
    scope: async () => {
        await transactionContext.afterCommit(() => metrics.afterCommit());
        await repository.save(entity);
    },
});
```

### `beforeAbort`

Runs before the active transaction aborts.

```ts
await transactionContext.run({
    scope: async () => {
        await transactionContext.beforeAbort(() => metrics.beforeAbort());
        throw new Error("abort transaction");
    },
});
```

### `afterAbort`

Runs after the active transaction aborts.

```ts
await transactionContext.run({
    scope: async () => {
        await transactionContext.afterAbort(() => metrics.afterAbort());
        throw new Error("abort transaction");
    },
});
```

On the commit path the order is `beforeStart -> afterStart -> beforeCommit -> afterCommit`. On the abort path it is `beforeStart -> afterStart -> beforeAbort -> afterAbort`.

## Before and after

```ts
// Before
await transactionContext.run(TRANSACTION_PROPAGATION.REQUIRED, async () => {
    await repository.save(entity);
});

// After
await transactionContext.run({
    propagation: TRANSACTION_PROPAGATION.REQUIRED,
    scope: async () => {
        await repository.save(entity);
    },
});
```
