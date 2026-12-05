---
"eridu-tech": minor
---

Give `IFileStorage` a flat, key-based API next to the `IFile` handle API.

- The contract is split into `IReadableFileStorage`, `IWritableFileStorage`, `IFileStorageBase` (`IReadableFileStorage & IWritableFileStorage`) and `IFileStorage` (`IFileStorageBase & IFileFactory`). `create(key)` is unchanged.
- Read methods take a key: `getText`, `getTextOrFail`, `getBytes`, `getBytesOrFail`, `getArrayBuffer`, `getArrayBufferOrFail`, `getReadableStream`, `getReadableStreamOrFail`, `getMetadata`, `getMetadataOrFail`, `exists`, `missing`, `getPublicUrl` and `getSignedDownloadUrl(key, settings?)`. The non-`OrFail` variants return `null` when the key is missing; the `OrFail` ones throw `KeyNotFoundFileError`.
- Write methods take a key: `put(key, content)`, `putStream(key, stream)`, `copy(source, destination)`, `copyOrFail`, `move`, `moveOrFail`, `getSignedUploadUrl(key, settings?)`, `saveHttpFiles`, `clear` and `removeMany`.
- `put`, `putStream`, the URL methods and `saveHttpFiles` apply the same storage-level defaults (`application/octet-stream` content type, plus the configured content disposition, encoding, cache control and content language) and throw the same `UnableTo*FileError` errors as the `IFile` methods, so both APIs behave identically.
- `IFile` is now a thin key-bound view over the flat implementation, so the handle and flat APIs cannot drift apart. Serde round-tripping through `FileSerdeTransformer` is unchanged.
- `saveHttpFiles(httpFiles)` accepts a single `IHttpFile` or any iterable of them, including an `IHttpFileCollection`. Each file is stored under its `IHttpFile.name` along with its `contentType` and `fileSize`, overwriting any existing file with the same key, and the promise resolves once every file has been written.

Breaking changes:

- `removeMany(files)` now takes `OneOrMore<string>` (keys only) and no longer accepts `IFile` values. Pass `file.key` instead.
- `FileDownloadUrlOptions` is renamed to `FileDownloadUrlSettings` and `FileUploadUrlOptions` to `FileUploadUrlSettings`.
- `IFile` is split into `IReadableFile` + `IWritableFile`, with `IFile` remaining their intersection. `IFile` members are unchanged.

`IHttpFile` is exported from `eridu-tech/http-router/contracts`; the new storage contracts are exported from `eridu-tech/file-storage/contracts`.

## Before and after

```ts
// Before
const file = fileStorage.create("avatar.png");
await file.put({ data });
const bytes = await file.getBytes();
await fileStorage.removeMany([file, otherFile]);

// After
await fileStorage.put("avatar.png", { data });
const bytes = await fileStorage.getBytes("avatar.png");
await fileStorage.removeMany(["avatar.png", otherFile.key]);
```
