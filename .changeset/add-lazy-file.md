---
"eridu-tech": minor
---

Add the `eridu-tech/lazy-file` entry point with lazy `Blob` and `File` implementations.

- `LazyBlob` and `LazyFile` extend the platform `Blob`/`File`, so `instanceof Blob` and `instanceof File` checks keep working.
- Content can be provided as `BlobPart[]` or as an already-lazy `{ stream, byteLength }` source; it is read only when the blob/file is consumed.
- The full `Blob`/`File` read API is implemented: `size`, `type`, `arrayBuffer()`, `bytes()`, `slice()`, `stream()` and `text()`, with `LazyFile` also exposing `name` and `lastModified`.
- `slice()` follows the `Blob.slice()` `start`/`end` rules: negative indexes count from the end, indexes are clamped to the content size, and ranges where `start >= end` produce an empty blob.

```ts
async function* chunks(): AsyncIterable<Uint8Array> {
    yield new TextEncoder().encode("Hello ");
    yield new TextEncoder().encode("world!");
}

const file = new LazyFile(
    { stream: chunks(), byteLength: 12 },
    "greeting.txt",
    { type: "text/plain" },
);

file instanceof File; // true
file.size; // 12
await file.text(); // "Hello world!" — the source is read only now
```
