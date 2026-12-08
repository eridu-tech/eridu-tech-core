---
"eridu-tech": minor
---

Add `runStream` to the semaphore so a stream can run while holding a slot for its whole lifetime.

- `ISemaphore.runStream(stream)` wraps an `AsyncIterable` and returns a `ReadableStream` of its values. A slot is acquired before the first value and released exactly once when the stream ends: after it is drained, when the consumer cancels or stops early (`break`, `reader.cancel()` or `iterator.return()`), and when the iterable throws.
- Nothing is acquired until the first value is requested, so building the stream does not hold a slot yet.
- A failed acquire throws before any value is yielded (`LimitReachedSemaphoreError`, `UnableToAcquireSemaphoreError`), and no release is attempted because nothing was acquired.
- The release is awaited, so the slot is never given back midway through teardown.
- `Semaphore` and `ProxySemaphore` implement `runStream`, which is part of `ISemaphore` exported from `eridu-tech/semaphore/contracts`.

```ts
async function* rows(): AsyncIterable<string> {
    yield "first";
    yield "second";
}

// A slot is held until the stream is drained, cancelled, or throws.
const stream = semaphore.runStream(rows());

for await (const row of stream) {
    console.log(row);
}
```
