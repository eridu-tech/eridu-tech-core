---
"eridu-tech": minor
---

Add the `isFileSize` guard for narrowing `IFileSize` values.

- `isFileSize(value)` returns `true` for a `FileSize` instance or any object that implements `IFileSize` with a `TO_BYTES` method, so values can be narrowed without an `instanceof` check.
- The guard lives in its own module and is exported from `eridu-tech/file-size`.
