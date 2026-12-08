---
"eridu-tech": minor
---

Add `runStream` to the transaction context so an async iterable can be wrapped with a transaction.

- `ITransactionRunner.runStream(iterable)` wraps an `AsyncIterable` with a transaction and returns a `ReadableStream` of its values. With `REQUIRED` propagation it reuses an active transaction, otherwise starts a new one when the stream is read.
- A transaction started by the stream is committed when the stream completes and aborted when the stream fails.
- `runStream(propagation, iterable)` accepts an explicit `TransactionPropagation` mode: `SUPPORTS` streams without a transaction, `MANDATORY` fails when none is active, and `NEVER` fails when one is active.
- `TransactionContext` and `ProxyTransactionRunner` implement the overloads, which are part of `ITransactionRunner` exported from `eridu-tech/transaction-context/contracts`.

```ts
async function* rows(): AsyncIterable<string> {
    yield "first";
    yield "second";
}

const stream = transactionContext.runStream({
    iterable: rows(),
    propagation: TRANSACTION_PROPAGATION.REQUIRED,
});

// The transaction commits when the stream completes and aborts when it fails.
for await (const row of stream) {
    console.log(row);
}
```
