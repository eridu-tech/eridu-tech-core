---
title: "HTTP Router middleware"
description: "eridu-tech/http-router/middlewares exports standalone middleware for the Winter TC fetch standard. A middleware is a plain function with the signature (..."
sidebar:
    label: "Middleware"
    order: 5
tags:
    - "http-router"
    - "middleware"
    - "wintertc"
seo:
    keywords:
        - "use"
        - "withTempFileStorage"
        - "Middleware"
        - "Winter TC"
        - "Hono"
---

`eridu-tech/http-router/middlewares` exports standalone middleware for the
[Winter TC](https://wintertc.org/) fetch standard. A middleware is a plain
function that receives a `Request` and a next handler and returns a `Response`,
or an invocable object exposing the same operation as `invoke`.
`WinterTcMiddleware` accepts either form. The combinators return standard
request handlers.

> [!NOTE]
>
> See the [`WinterTcMiddleware`](/api/http-router/contracts/type-aliases/wintertcmiddleware/) and [`IWinterTcMiddlewareObject`](/api/http-router/contracts/type-aliases/iwintertcmiddlewareobject/) API docs for their type signatures and method signatures.

Because everything is expressed with the standard `Request` and `Response`
objects, these middleware work with any Winter TC compatible handler: the
bundled `HttpRouter`, handlers from frameworks such as
[Hono](https://hono.dev/), or a hand-written `fetch` function on Node.js, Bun,
Deno, and Cloudflare Workers.

## Composing handlers with `use`

`use` wraps a Winter TC request handler with one or more middlewares and
returns a new Winter TC request handler. The first middleware in the list runs
outermost.

> [!NOTE]
>
> See the [`use`](/api/http-router/core/functions/use/) API docs for the function signature.

```ts file=./samples/use-middleware.ts

```

> [!TIP]
>
> A middleware can short-circuit by returning a response without calling
> `next(request)`, and it can inspect or replace the response returned by
> `next(request)`.

The returned function is just another Winter TC handler, so it can be handed to
any runtime or framework that accepts a standard fetch handler.
Here it wraps a Hono application, so Hono keeps handling routing while the
middleware runs around it:

```ts file=./samples/use-with-hono.ts

```

## Parsing multipart requests with `withTempFileStorage`

`withTempFileStorage` parses `multipart/form-data` requests before the next
handler runs. File parts are written through an `ITempFileStorageAdapter` and
exposed as `LazyFile` values, so reading them does not buffer the whole upload
in memory. The request passed to `next` is a `ParsedMultipartRequest` whose
`formData()` returns the already-parsed fields.

> [!NOTE]
>
> See the [`withTempFileStorage`](/api/http-router/middlewares/functions/withtempfilestorage/) API docs for the function signature and settings.

```ts file=./samples/with-temp-file-storage.ts

```

- `ToTempFileStorageAdapter` reuses any `IFileStorageAdapter` as temp storage:
  the S3 bucket in the examples above, or the file system, FTP, SFTP, or WebDAV.
  See the [`ITempFileStorageAdapter`](/api/http-router/contracts/type-aliases/itempfilestorageadapter/) API docs for its contract method signatures.
- The bucket must already exist, or be created once with
  `await s3FileStorageAdapter.init()`.
- `multipartSettings` configures the multipart parser limits.
- `createFileId` creates unique ids for stored files and for parts without a
  field name.
- Non-multipart requests are passed through unchanged.
- An unparsable body throws `MultipartParsingHttpError` with the parser error on
  `cause`, and a stored part that has disappeared throws
  `TempFileNotFoundHttpError`.
- The middleware only writes temp files; it never deletes them. Call
  `adapter.clear()` on an interval to remove unused data, for example from the
  job scheduler of your choice or a `setInterval` timer.

> [!NOTE]
>
> See the [`WithTempFileStorageSettings`](/api/http-router/middlewares/type-aliases/withtempfilestoragesettings/) and [`MultipartParserSettings`](/api/http-router/middlewares/type-aliases/multipartparsersettings/) API docs for the settings type signatures, fields, and defaults.

Since it is a Winter TC middleware too, it can parse uploads for a Hono
application as well. Hono's `c.req.formData()` then resolves with the fields
that were already parsed, and file parts are lazy `File` instances:

```ts file=./samples/with-temp-file-storage-hono.ts

```

> [!NOTE]
>
> `ITempFileStorageAdapter` and the middleware errors are exported from
> `eridu-tech/http-router/contracts`, while `use` and `withTempFileStorage` are
> exported from `eridu-tech/http-router/middlewares`. The Hono examples use the
> `hono` package, which is already a dev dependency of this repository.
