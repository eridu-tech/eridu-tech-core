---
"eridu-tech": minor
---

Rework the `http-router` contracts: handler arguments, response helpers, and file uploads.

**Handlers, middleware, and the request**

- `HttpHandlerArgs` now carries only `{ req }`. Handlers no longer receive `res`, the shared execution `context`, or per-request response helpers, and the `HttpHandlerIncomingArgs`, `HttpHandlerOutgoingArgs`, and `IHttpResHelpers` types are removed.
- The request-scoped execution context is exposed as `IHttpReq.context`, so handlers and middleware share request values through `req.context` instead of a separate `context` argument.

```ts
// Before — the handler received the response builder, the helpers, and a
// separate execution context.
router.endpoint({
    url: "/users/:id",
    method: ["GET"],
    handler: ({ req, context, json }) => {
        const user = context.getOrFail(USER);
        return json({ user, params: req.params() });
    },
});

// After — the request carries the context and the helpers live on `HttpRes`.
router.endpoint({
    url: "/users/:id",
    method: ["GET"],
    handler: ({ req }) => {
        const user = req.context.getOrFail(USER);
        return HttpRes.json({ user, params: req.params() });
    },
});
```

- Schema validation methods (`cookies`, `json`, `params`, `searchParams`, `headers`, `fields`) throw the `ValidationError` raised by the schema instead of an `HttpError`. `HttpRouter` converts the `ValidationError` into a 400 `HttpError` response at the boundary, so clients still receive a 400 while handlers, middleware, and tests can catch `ValidationError` directly.

```ts
// Before — the body reader wrapped the failure in an HttpError.
try {
    await req.json(createUserSchema);
} catch (error) {
    error instanceof HttpError; // true
}

// After — the schema's own ValidationError is thrown; the router still answers 400.
try {
    await req.json(createUserSchema);
} catch (error) {
    error instanceof ValidationError; // true
}
```

- `HttpReq` body readers (`text()`, `json()`, `arrayBuffer()`, `bytes()`, `blob()`, `files()`, `fields`) memoize their result locally, so calling any of them more than once no longer throws a body-already-used error. Repeated calls resolve with the same value (and the same `Blob`/`ArrayBuffer`/`Uint8Array` instance where applicable).

```ts
// Before — the second call threw because the body was already consumed.
await req.text();
await req.text(); // throws "body already used"

// After — both calls resolve with the same value.
const first = await req.text();
const again = await req.text(); // same string
```

- `IWinterTcMiddlewareObject` is now an invocable object (`IInvocableObject`) instead of a function type alias, matching what `use()` already supports at runtime through `callInvocable`.

```ts
// Before — the type only accepted a plain function.
const timing: IWinterTcMiddlewareObject = async (request, next) => {
    return next(request);
};

// After — a function or an invocable object is accepted.
const timing: IWinterTcMiddlewareObject = {
    invoke: async (request, next) => {
        return next(request);
    },
};
```

**Route groups**

- `IHttpRouterBase.group` no longer hands the callback a sub-router: both overloads now take an `Invocable<[], void>` — register routes through the same router instance — and the `HttpRouteGroup`, `HttpRouteGroupFn`, and `IHttpRouteGroupObject` types are removed.
- The group prefix and the inherited middlewares are carried in the execution context while the callback runs, so nesting accumulates prefixes, middleware added inside a group stays inside it, and the scope is restored once the callback returns.
- `HttpRouterSettings.executionContext` is now required: it is the context that carries that group state, so the router can no longer fall back to an implicit one.

```ts
// Before — the callback received a sub-router to register routes on.
router.group("/admin", (admin) => {
    admin.use(requireAdmin);
    admin.endpoint({
        url: "/panel",
        method: ["GET"],
        handler: () => HttpRes.text("panel"),
    });
});

// After — the callback registers on the same router, and the group state
// comes from the execution context.
const router = new HttpRouter({
    router: defaultHttpRouterAdapter(),
    executionContext: new ExecutionContext(new AlsExecutionContextAdapter()),
});

router.group("/admin", () => {
    router.use(requireAdmin); // only applies inside /admin
    router.endpoint({
        url: "/panel",
        method: ["GET"],
        handler: () => HttpRes.text("panel"),
    });

    router.group("/reports", () => {
        router.endpoint({
            url: "/daily",
            method: ["GET"],
            handler: () => HttpRes.text("daily"), // GET /admin/reports/daily
        });
    });
});
```

**Responses**

- Response building moves from the injected helpers and the standalone `httpResHelpers` object to static methods on `HttpRes`: `HttpRes.create()`, `HttpRes.fromWebRes(response)`, `HttpRes.text(content)`, `HttpRes.html(content)`, `HttpRes.json(content, schema?)`, `HttpRes.notFound()`, `HttpRes.redirect(url)`, and `HttpRes.permanentRedirect(url)`. The constructor is now private, so use `HttpRes.create()` (or one of the helpers) instead of `new HttpRes()`.
- `HttpRes.json` keeps accepting an optional Standard Schema and validates the content before serialization.

```ts
// Before — the response was built through the per-request helpers.
router.endpoint({
    url: "/users",
    method: ["GET"],
    handler: ({ json, notFound }) =>
        users.length === 0 ? notFound() : json(users),
});

// After — the same helpers are static methods on `HttpRes`.
router.endpoint({
    url: "/users",
    method: ["GET"],
    handler: () =>
        users.length === 0 ? HttpRes.notFound() : HttpRes.json(users),
});

// Schemas, redirects, and a manually built response.
HttpRes.json(users, listUsersSchema); // validated before serialization
HttpRes.permanentRedirect("/users");
HttpRes.create().setStatus(418).setHeader("X-Teapot", "yes");
```

- `HttpRes` cookie helpers (`putCookie`, `removeCookie`, `withoutCookies`) mutate the response headers in place, so replacing or removing an existing cookie takes effect while unrelated cookies and headers are preserved.

```ts
// Before — the helpers rebuilt the header map, which merged the Set-Cookie
// values, so replacing or removing one cookie also changed the others.
const res = HttpRes.create();
res.putCookie("session", "abc123");
res.putCookie("theme", "dark");
res.removeCookie("session"); // the "theme" cookie could disappear with it

// After — only the targeted cookie is touched.
const res = HttpRes.create();
res.putCookie("session", "abc123", { httpOnly: true });
res.putCookie("theme", "dark");
res.putCookie("session", "def456"); // replaces only "session"
res.removeCookie("theme"); // removes only "theme"
```

**File uploads**

- `IHttpReq.files()` now returns `IHttpReqFiles` — replacing the removed `HttpReqFiles` record type — an iterable of `[field, collection]` pairs with `get(field)`, `getOrFail(field)`, and `has(field)`.
- `files(schema?)` accepts an optional schema. With a schema, the declared fields are validated, only the declared fields are returned, and uploads to undeclared file fields are rejected. Without a schema, a collection is returned for every form field without validation — fields that hold no upload have an empty collection. Declared fields without an upload are omitted.

```ts
// Before — the result was a record keyed by field name.
const files = await req.files({ avatar: { contentType: "image/png" } });
const avatar = files.avatar;

// After — the result is iterable and exposes lookups.
const files = await req.files({
    avatar: {
        contentType: "image/png",
        maxFileSize: FileSize.fromMegaBytes(2),
        max: 1,
    },
    docs: {
        contentType: /^application\/pdf$/,
        optional: true,
        max: 5,
    },
});

const avatar = files.getOrFail("avatar").firstOrFail();
for (const [field, collection] of files) {
    console.log(field, collection.size());
}
```

- `IHttpFileCollection.getOrFail()` and `firstOrFail()` now throw `IndexOutOfBoundFileHttpError` (carrying `fieldName` and `index`); `IHttpReqFiles.getOrFail()` throws `NotFoundFileHttpError` (carrying `fieldName`); and `files(schema)` throws `ValidationFileHttpError` (carrying the failed field names and their messages in `results`). All three errors are exported from `eridu-tech/http-router/contracts`, and `HttpRouter` converts them into a 400 `HttpError` response — with the field results in `details` for validation failures.

```ts
try {
    await req.files({ avatar: { contentType: "image/png" } });
} catch (error) {
    if (error instanceof ValidationFileHttpError) {
        console.log(error.results); // { avatar: 'Expected "image/png" ...' }
    }
}
```

- `StaticFileDef`: `fileSize` is replaced by `maxFileSize` (`IFileSize | null`, where `null` means no limit); `contentType` accepts `string | RegExp | FileStringValidator`; `name` accepts `RegExp | FileStringValidator`; `optional` defaults to `false`, `min` to `1` (`0` when optional), and `max` to `1`.
- New `FileStringValidator` and `FileValidationResult` types for custom content-type and file-name validators, and `DynamicFileDef` now receives an `IHttpFileCollection | null` (`null` when the field has no uploads).

```ts
// Before — only exact strings, regexes, and a `fileSize` limit were accepted.
const schema = {
    avatar: {
        contentType: "image/png",
        fileSize: FileSize.fromMegaBytes(2),
        name: /\.png$/,
    },
};

// After — the limit is named `maxFileSize`, and the content type and name also
// accept validators that receive the value and return a message or `null`.
const endsWithPng: FileStringValidator = (name) =>
    name.endsWith(".png")
        ? null
        : `Expected a ".png" file but received "${name}".`;

const schema = {
    avatar: {
        contentType: /^image\/(png|jpeg)$/,
        maxFileSize: FileSize.fromMegaBytes(2),
        name: endsWithPng,
    },
};
```

```ts
// Before — a dynamic definition always received a collection.
cover: (collection) => (collection.size() > 3 ? "Too many files" : null),

// After — the collection is `null` when the field has no uploads.
cover: (collection) =>
    collection === null ? "A cover image is required" : null,
```

- `RawFormData` maps each field to `OneOrArray<string | IHttpFile>`, so a field can mix text values and file uploads.

```ts
// Before — a field was either all text or all files.
const value = data["tags"]; // string | string[] | IHttpFile | IHttpFile[]

// After — a single field can hold both.
const value = data["tags"]; // string | IHttpFile | Array<string | IHttpFile>
```

**Testing requests**

- `HttpReq.test(url)` now returns a `TestHttpReqBuilder` instead of a ready `IHttpReq`. The builder starts as a `GET` request to the given path and offers chainable `set*`, `add*`, and `remove*` methods for the http method, hostname, path params, search params, headers, cookies, and context, plus `setJson`, `setFormUrlEncoded`, `setFormData`, and `setBody` for the body variants. Call `build()` to get the `IHttpReq`.
- Every builder method returns a new builder and never mutates the one it was called on, so partial setups can safely be shared and extended between tests.
- `updateContext(fn)` sets and manipulates the `IHttpReq.context`, so tests can seed request values such as the current active user without a real auth flow.
- `HttpReq.test` no longer accepts a settings object, and the builder removes the boilerplate of hand-crafting a web `Request` — encoding the body, setting the matching `Content-Type`, building the URL from a hostname and search params, and serializing cookies — for every test that needs a request.

```ts
// Before — a settings object that produced the request directly.
const httpReq = HttpReq.test({
    method: "POST",
    url: "/users/1",
    params: { id: "1" },
    headers: { "x-request-id": "r1" },
    body: { type: "application/json", data: { name: "Ada" } },
});

// After — a chainable builder that you finish with `build()`.
const httpReq = HttpReq.test("/users/1")
    .setMethod("POST")
    .addParam("id", "1")
    .addHeader("x-request-id", "r1")
    .setJson({ name: "Ada" })
    .build();
```

```ts
// Before — building the web Request by hand meant matching the headers to the
// body yourself.
const httpReq = HttpReq.fromWebReq(
    new Request("https://test.local/upload", {
        method: "POST",
        headers: { "Content-Type": "multipart/form-data" },
        body: formData,
    }),
);

// After — the builder encodes the body and sets the headers it needs.
const httpReq = HttpReq.test("/upload")
    .setMethod("POST")
    .setFormData({ name: "Ada" })
    .build();
```

```ts
// Builder instances are immutable: extending one leaves the original intact.
const base = HttpReq.test("/users").setMethod("POST");
const authenticated = base.addHeader("authorization", "Bearer token");

base.build().headers()["authorization"]; // undefined
authenticated.build().headers()["authorization"]; // "Bearer token"
```

```ts
// Seed the request context instead of standing up an auth flow.
const httpReq = HttpReq.test("/users/1")
    .updateContext((context) => context.add(USER, { id: "1", role: "admin" }))
    .build();

httpReq.context.getOrFail(USER); // { id: "1", role: "admin" }
```
