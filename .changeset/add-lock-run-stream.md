---
"eridu-tech": minor
---

Add `runStream` to the lock so a stream can run while the lock is held for its whole lifetime.

- `ILock.runStream(stream)` wraps an `AsyncIterable` and returns a `ReadableStream` of its values. The lock is acquired before the first value and released exactly once when the stream ends: after it is drained, when the consumer cancels or stops early (`break`, `reader.cancel()` or `iterator.return()`), and when the iterable throws.
- Nothing is acquired until the first value is requested, so building the stream does not lock anything yet.
- A failed acquire throws before any value is yielded (`FailedAcquireLockError`, `UnableToAcquireLockError`), and no release is attempted because nothing was acquired.
- The release is awaited, so the lock is never given back midway through teardown.
- `Lock` and `ProxyLock` implement `runStream`, which is part of `ILock` exported from `eridu-tech/lock/contracts`.

```ts
async function* rows(): AsyncIterable<string> {
    yield "first";
    yield "second";
}

// The lock is held until the stream is drained, cancelled, or throws.
const stream = lock.runStream(rows());

for await (const row of stream) {
    console.log(row);
}
```
