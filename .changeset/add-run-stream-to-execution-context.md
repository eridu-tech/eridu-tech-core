---
"eridu-tech": minor
---

Add `runStream` to the execution context so an iterable can run inside a snapshot of the current context.

- `IExecutionContext.runStream(iterable)` accepts an `Iterable<TValue>` or an `AsyncIterable<TValue>` and returns an iterable of the same kind. It does not consume the source: nothing is pulled until the returned iterable is iterated.
- The context is snapshotted when `runStream` is called, not when iteration starts, so a stream created inside `run()` can still be iterated after the run has returned.
- Each `next`, `return` and `throw` call on the wrapped iterator runs inside the captured snapshot, so the iterable's own code (for example a generator body) reads and writes that context. The consumer's `for…of`/`for await` body keeps its own context and is not switched to the snapshot.
- Mutations made inside the stream apply to the snapshot and never leak into the surrounding context. A `run`, `bind` or nested `runStream` created inside the stream starts from the stream snapshot and leaves it unchanged.
- Closing the iteration early (`break` or `iterator.return()`) and throwing into the iterator (`iterator.throw()`) run the iterable's `finally`/`catch` blocks inside the snapshot, so cleanup sees the same context.
- `ExecutionContext` and `ProxyExecutionContext` implement `runStream`, and the overloads are part of `IExecutionContext` exported from `eridu-tech/execution-context/contracts`.

```ts
const REQUEST_ID = contextToken<string>("REQUEST_ID");

async function* rows(): AsyncIterable<string> {
    yield executionContext.getOr(REQUEST_ID, "none");
}

const stream = executionContext.run(() => {
    executionContext.put(REQUEST_ID, "r1");
    return executionContext.runStream(rows()); // the snapshot is taken here
});

for await (const requestId of stream) {
    console.log(requestId); // "r1"
}
```
