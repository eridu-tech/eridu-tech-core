---
"eridu-tech": minor
---

Add `saveHttpFiles` to `IFileStorage` and `FileStorage` so uploaded HTTP files can be persisted in one call.

- `saveHttpFiles(httpFiles)` accepts a single `IHttpFile` or an array of them.
- Each file is stored under its `IHttpFile.name` along with its `contentType` and `fileSize`, overwriting any existing file with the same key.
- The returned promise resolves once every file has been written.

`IHttpFile` is exported from `eridu-tech/http-router/contracts`.
