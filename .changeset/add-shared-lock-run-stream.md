---
"eridu-tech": minor
---

Add stream helpers to the shared lock so a stream can run while holding a reader slot or the writer lock for its whole lifetime.

- `ISharedLock.runReaderStream(stream)` wraps an `AsyncIterable` and returns a `ReadableStream` of its values. A reader slot is acquired before the first value and released exactly once when the stream ends: after it is drained, when the consumer cancels or stops early, and when the iterable throws.
- `ISharedLock.runWriterStream(stream)` does the same for the writer lock.
- Nothing is acquired until the first value is requested. A failed acquire throws before any value is yielded (`LimitReachedReaderSemaphoreError`, `FailedAcquireWriterLockError`, ...), and no release is attempted because nothing was acquired.
- The release is awaited, so the reader slot or writer lock is never given back midway through teardown.
- `SharedLock` and `ProxySharedLock` implement both members, which are part of `ISharedLock` exported from `eridu-tech/shared-lock/contracts`.

```ts
async function* rows(): AsyncIterable<string> {
    yield "first";
    yield "second";
}

// A reader slot is held until the stream is drained, cancelled, or throws.
const stream = sharedLock.runReaderStream(rows());

for await (const row of stream) {
    console.log(row);
}
```
