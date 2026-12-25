---
title: "FileStorage middlewares"
description: "The withHttpFileStorageError middleware converts every file error thrown by the wrapped endpoint or downstream middleware into an HttpError, so the requ..."
sidebar:
    label: "Middlewares"
    order: 7
tags:
    - "filestorage"
    - "middlewares"
seo:
    keywords:
        - "FileStorage"
        - "Middlewares"
        - "withHttpFileStorageError"
---

## withHttpFileStorageError middleware {#with_http_file_storage_error_middleware}

The `withHttpFileStorageError` middleware converts every file error thrown by the wrapped endpoint or downstream middleware into an `HttpError`, so the request fails with a meaningful status code instead of a generic `500`. Errors that are not file errors are rethrown untouched, and the original error is preserved as the `cause`.

### Usage

```ts file=./samples/with-http-file-storage-error.ts

```

### Status codes

- `400` — `InvalidKeyFileError`
- `404` — `KeyNotFoundFileError`
- `503` — every `UnableTo*FileError`, for example `UnableToGetPublicUrlFileError` and `UnableToCopyFileError`

A `400` response means the file key is invalid. A `404` response means the file key does not exist. A `503` response means the file storage adapter failed, so the same request can be retried later. The original error is preserved as the `cause`, and no identifiers are exposed in the response body.

## Using a FileStorage adapter as temp storage

`ToTempFileStorageAdapter` from `eridu-tech/http-router/to-temp-file-storage-adapter` adapts any [`IFileStorageAdapter`](/api/file-storage/contracts/type-aliases/ifilestorageadapter/) to the `ITempFileStorageAdapter` contract used by the [`withTempFileStorage`](/docs/components/web/http_router/middlewares/) WinterTC middleware:

```ts file=./samples/with-temp-file-storage-adapter.ts

```

`ITempFileStorageAdapter` is exported from `eridu-tech/http-router/contracts`, and `withTempFileStorage` from `eridu-tech/http-router/middlewares`. The adapter writes uploaded parts with `putStream`, defaulting an unknown content type to `application/octet-stream`, reads them with `getStream`, and removes every stored file with `clear()`. Files are stored under generated ids and exposed as `LazyFile` values; reading a file that has disappeared throws `TempFileNotFoundError`.

## Further information

For further information refer to [`eridu-tech/file-storage`](/api/file-storage/core/) API docs.
