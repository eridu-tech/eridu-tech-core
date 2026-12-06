---
"eridu-tech": minor
---

Simplify HTTP handler arguments and expose the response helpers on `HttpRes`.

- `HttpHandlerArgs` from `eridu-tech/http-router/contracts` now carries only `{ req }`. Handlers no longer receive `res`, the shared execution `context`, or per-request response helpers, and the `HttpHandlerIncomingArgs`, `HttpHandlerOutgoingArgs`, and `IHttpResHelpers` types are removed.
- The request-scoped execution context is now exposed as `IHttpReq.context`, so handlers and middleware share request values through `req.context` instead of a separate `context` argument.
- Validation methods no longer convert schema failures into an `HttpError`; they throw the `ValidationError` raised by the schema. `HttpRouter` transforms the `ValidationError` into a 400 `HttpError` response at the boundary, so clients still receive the same 400 response while handlers, middleware, and tests can catch `ValidationError` directly.
- `HttpReq` body readers (`text()`, `json()`, `arrayBuffer()`, `bytes()`, `blob()`, `files()`, `fields`) memoize their result locally, so calling any of them more than once no longer throws a body-already-used error. Repeated calls resolve with the same value (and the same `Blob`/`ArrayBuffer`/`Uint8Array` instance where applicable).
- Response building moves from the injected helpers and the standalone `httpResHelpers` object to static methods on `HttpRes`: `HttpRes.create()`, `HttpRes.fromWebRes(response)`, `HttpRes.text(content)`, `HttpRes.html(content)`, `HttpRes.json(content, schema?)`, `HttpRes.notFound()`, `HttpRes.redirect(url)`, and `HttpRes.permanentRedirect(url)`. The constructor is now private, so use `HttpRes.create()` (or one of the helpers) instead of `new HttpRes()`.
- `HttpRes.json` keeps accepting an optional Standard Schema and validates the content before serialization.
- `HttpRes` cookie helpers (`putCookie`, `removeCookie`, `withoutCookies`) now mutate the response headers in place, so replacing or removing an existing cookie takes effect while unrelated cookies and headers are preserved.
