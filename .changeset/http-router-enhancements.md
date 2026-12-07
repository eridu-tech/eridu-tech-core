---
"eridu-tech": minor
---

Rework the `http-router` contracts: handler arguments, response helpers, and file uploads.

**Handlers, middleware, and the request**

- `HttpHandlerArgs` now carries only `{ req }`. Handlers no longer receive `res`, the shared execution `context`, or per-request response helpers, and the `HttpHandlerIncomingArgs`, `HttpHandlerOutgoingArgs`, and `IHttpResHelpers` types are removed.
- The request-scoped execution context is exposed as `IHttpReq.context`, so handlers and middleware share request values through `req.context` instead of a separate `context` argument.
- Schema validation methods (`cookies`, `json`, `params`, `searchParams`, `headers`, `fields`) throw the `ValidationError` raised by the schema instead of an `HttpError`. `HttpRouter` converts the `ValidationError` into a 400 `HttpError` response at the boundary, so clients still receive a 400 while handlers, middleware, and tests can catch `ValidationError` directly.
- `HttpReq` body readers (`text()`, `json()`, `arrayBuffer()`, `bytes()`, `blob()`, `files()`, `fields`) memoize their result locally, so calling any of them more than once no longer throws a body-already-used error. Repeated calls resolve with the same value (and the same `Blob`/`ArrayBuffer`/`Uint8Array` instance where applicable).
- `IWinterTcMiddlewareObject` is now an invocable object (`IInvocableObject`) instead of a function type alias, matching what `use()` already supports at runtime through `callInvocable`.

**Route groups**

- `IHttpRouterBase.group` no longer hands the callback a sub-router: both overloads now take an `Invocable<[], void>` — register routes through the same router instance — and the `HttpRouteGroup`, `HttpRouteGroupFn`, and `IHttpRouteGroupObject` types are removed.
- The group prefix and the inherited middlewares are carried in the execution context while the callback runs, so nesting accumulates prefixes, middleware added inside a group stays inside it, and the scope is restored once the callback returns.
- `HttpRouterSettings.executionContext` is now required: it is the context that carries that group state, so the router can no longer fall back to an implicit one.

**Responses**

- Response building moves from the injected helpers and the standalone `httpResHelpers` object to static methods on `HttpRes`: `HttpRes.create()`, `HttpRes.fromWebRes(response)`, `HttpRes.text(content)`, `HttpRes.html(content)`, `HttpRes.json(content, schema?)`, `HttpRes.notFound()`, `HttpRes.redirect(url)`, and `HttpRes.permanentRedirect(url)`. The constructor is now private, so use `HttpRes.create()` (or one of the helpers) instead of `new HttpRes()`.
- `HttpRes.json` keeps accepting an optional Standard Schema and validates the content before serialization.
- `HttpRes` cookie helpers (`putCookie`, `removeCookie`, `withoutCookies`) mutate the response headers in place, so replacing or removing an existing cookie takes effect while unrelated cookies and headers are preserved.

**File uploads**

- `IHttpReq.files()` now returns `IHttpReqFiles` — replacing the removed `HttpReqFiles` record type — an iterable of `[field, collection]` pairs with `get(field)`, `getOrFail(field)`, and `has(field)`.
- `files(schema?)` accepts an optional schema. With a schema, the declared fields are validated, only the declared fields are returned, and uploads to undeclared file fields are rejected. Without a schema, a collection is returned for every form field without validation — fields that hold no upload have an empty collection. Declared fields without an upload are omitted.
- `IHttpFileCollection.getOrFail()` and `firstOrFail()` now throw `IndexOutOfBoundFileHttpError` (carrying `fieldName` and `index`); `IHttpReqFiles.getOrFail()` throws `NotFoundFileHttpError` (carrying `fieldName`); and `files(schema)` throws `ValidationFileHttpError` (carrying the failed field names and their messages in `results`). All three errors are exported from `eridu-tech/http-router/contracts`, and `HttpRouter` converts them into a 400 `HttpError` response — with the field results in `details` for validation failures.
- `StaticFileDef`: `fileSize` is replaced by `maxFileSize` (`IFileSize | null`, where `null` means no limit); `contentType` accepts `string | RegExp | FileStringValidator`; `name` accepts `RegExp | FileStringValidator`; `optional` defaults to `false`, `min` to `1` (`0` when optional), and `max` to `1`.
- New `FileStringValidator` and `FileValidationResult` types for custom content-type and file-name validators, and `DynamicFileDef` now receives an `IHttpFileCollection | null` (`null` when the field has no uploads).
- `RawFormData` maps each field to `OneOrArray<string | IHttpFile>`, so a field can mix text values and file uploads.

**Testing requests**

- `HttpReq.test(url)` now returns a `TestHttpReqBuilder` instead of a ready `IHttpReq`. The builder starts as a `GET` request to the given path and offers chainable `set*`, `add*`, and `remove*` methods for the http method, hostname, path params, search params, headers, cookies, and context, plus `setJson`, `setFormUrlEncoded`, `setFormData`, and `setBody` for the body variants. Call `build()` to get the `IHttpReq`.
- Every builder method returns a new builder and never mutates the one it was called on, so partial setups can safely be shared and extended between tests.
- `updateContext(fn)` sets and manipulates the `IHttpReq.context`, so tests can seed request values such as the current active user without a real auth flow.
- `HttpReq.test` no longer accepts a settings object, and the builder removes the boilerplate of hand-crafting a web `Request` — encoding the body, setting the matching `Content-Type`, building the URL from a hostname and search params, and serializing cookies — for every test that needs a request.
