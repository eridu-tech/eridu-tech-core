---
"eridu-tech": minor
---

Add `runStream` to the generic pool so a stream can borrow a client for its whole lifetime.

- `IGenericPoolBase.runStream(stream, client)` binds an `AsyncIterable` to an already acquired client and returns a `ReadableStream` of the same values. The client is released exactly once when the stream ends: after it is drained, when the consumer cancels or stops early, and when the iterable throws. The release is awaited after the wrapped stream has closed, so the client is never handed back midway through teardown.
- `runStream` is synchronous and does not acquire a client, so the caller passes one obtained with `acquireOrFail`.
- A stream that is never read does not release its client. Call `release` in your own `finally` block when you bind a stream and never consume it.
- `QueuePool` releases the client through its stream lifecycle wrapper, and `NoOpPool` returns `ReadableStream.from(stream)`.
- `runStream` is part of `IGenericPoolBase` exported from `eridu-tech/generic-pool/contracts`.

```ts
const client = await pool.acquireOrFail();

// The client is released once when the stream ends.
const stream = pool.runStream(rows(client), client);

for await (const row of stream) {
    console.log(row);
}
```
