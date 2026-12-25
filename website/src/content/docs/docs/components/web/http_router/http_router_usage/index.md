---
title: "HTTP Router usage"
description: "The eridu-tech/http-router component provides a framework-agnostic HTTP router built on top of the Hono router engine. It implements the Winter TC fetch..."
sidebar:
    label: "Usage"
    order: 1
tags:
    - "http-router"
    - "routing"
    - "middleware"
    - "wintertc"
seo:
    keywords:
        - "HttpRouter"
        - "Routing"
        - "Middleware"
        - "HTTP"
        - "Winter TC"
---

The `eridu-tech/http-router` component provides a framework-agnostic HTTP router built on top of the [Hono](https://hono.dev/) router engine. It implements the **Winter TC fetch object standard**, which means it exposes a standard `fetch(request): Response` signature. This allows it to be integrated directly into any runtime or framework that supports the Fetch API including Node.js, Bun, Deno, Cloudflare Workers, Next.js, Nuxt, SvelteKit, and more.

The router provides typed path parameters, a middleware chain with a request-scoped context, static response helpers on `HttpRes`, cookie management, file upload validation, and schema-based request validation.

## Initial configuration

To begin using the `HttpRouter` class, you'll need to create and configure an instance:

### 1. Create the router

```ts file=./samples/http-router-initial-config.ts

```

The `router` setting accepts any Hono-compatible router instance. For most use cases, the pre-configured `SmartRouter` with `RegExpRouter` and `TrieRouter` provides the best balance of performance and feature support.

### 2. Use the bundled default adapter

You can use the bundled `defaultHttpRouterAdapter`:

```ts file=./samples/default-adapter-http-router-initial-config.ts

```

The `executionContext` setting is required. The router uses it to carry the active route group's prefix and inherited middlewares while the group callback runs.

> [!NOTE]
>
> Here is a complete list of settings for the [`HttpRouter`](/api/http-router/core/type-aliases/httproutersettings/) class.

## HttpRouter basics

### Defining endpoints

#### Basic endpoints

You can register an endpoint using the `endpoint` method with a URL pattern and handler:

```ts file=./samples/basic-endpoint.ts

```

#### HTTP methods

You can specify one or more HTTP methods an endpoint responds to:

```ts file=./samples/http-methods.ts

```

When no `method` is specified, the endpoint responds to **all** HTTP methods (GET, POST, PUT, DELETE, PATCH, OPTIONS, HEAD, CONNECT, TRACE).

You can also use custom HTTP methods like `PURGE`:

```ts file=./samples/custom-http-method.ts

```

#### Multiple methods

You can register the same handler for multiple methods at once:

```ts file=./samples/multiple-methods.ts

```

#### Path parameters

Define dynamic path segments with `:paramName` syntax. The router automatically extracts path parameters and makes them available via `req.params()`:

```ts file=./samples/path-parameters.ts

```

Multiple path parameters are also supported:

```ts file=./samples/multiple-path-parameters.ts

```

#### Optional parameters

Parameters can be made optional with the `` suffix. The route matches both with and without the parameter:

```ts file=./samples/optional-parameters.ts

```

#### Wildcard patterns

Use `*` as a wildcard segment to match any value:

```ts file=./samples/wildcard-pattern.ts

```

Deep wildcards match across multiple path segments:

```ts file=./samples/deep-wildcard.ts

```

#### Regex-constrained parameters

You can constrain path parameters with regular expressions:

```ts file=./samples/regex-constrained-parameters.ts

```

You can also use regexp patterns that include slashes:

```ts file=./samples/regex-parameters-with-slashes.ts

```

#### Method matching behaviour

If a request arrives for a path that exists but with a method that is not registered, the router returns a `404 Not Found` response:

```ts file=./samples/method-matching-behaviour.ts

```

### Route grouping

You can group routes under a common prefix using the `group` method. The callback registers routes on the same router instance; the group prefix and inherited middlewares are carried in the router's execution context while the callback runs:

```ts file=./samples/route-grouping.ts

```

Routes defined inside the group are automatically prefixed. For example, `/users` becomes `/api/users`. Both the `group(callback)` and `group(prefix, callback)` overloads register on the same router instance.

Groups can also be nested. Nesting accumulates prefixes, and middleware registered with `use()` inside a group inherits the middleware registered before the group while staying confined to that group: it does not run for routes registered afterwards on the parent router or for later sibling groups.

```ts file=./samples/nested-group.ts

```

### Handler arguments

Handlers receive an object with a single property, `req`.

> [!NOTE]
>
> See the [`HttpHandlerArgs`](/api/http-router/contracts/type-aliases/httphandlerargs/) API docs for the handler argument type signature.

#### `req` The incoming request

The `req` object provides access to all request data:

```ts file=./samples/handler-req-access.ts

```

Body readers (`text()`, `json()`, `arrayBuffer()`, `bytes()`, `blob()`, `files()`, `fields()` and `formData()`) memoize their result, so calling the same reader more than once resolves with the same value, and with the same `Blob`, `ArrayBuffer`, or `Uint8Array` instance where applicable.

`req.formData()` returns the raw, unparsed form data. Each field maps to a single value or an array of values when the field name repeats, and the result resolves with `{}` when the request has no form body.

> [!NOTE]
>
> See the [`RawFormData`](/api/http-router/contracts/type-aliases/rawformdata/) API docs for the form data type signature.

#### `req.context`

The request-scoped execution context is exposed as `req.context`. It is a shared key-value store that lives for the duration of a single request and persists across the middleware chain and the final handler, making it ideal for passing data between middleware and handlers:

```ts file=./samples/handler-context.ts

```

### Responses

Build responses with the static methods on `HttpRes`. The constructor is private, so use `HttpRes.create()` for a manual response.

```ts file=./samples/handler-res-builder.ts

```

#### text

```ts file=./samples/helper-text.ts

```

#### html

```ts file=./samples/helper-html.ts

```

#### json

```ts file=./samples/helper-json.ts

```

The `json` helper also accepts an optional Standard Schema for runtime validation:

```ts file=./samples/helper-json-with-schema.ts

```

#### notFound

```ts file=./samples/helper-not-found.ts

```

#### redirect

```ts file=./samples/helper-redirect.ts

```

#### permanentRedirect

```ts file=./samples/helper-permanent-redirect.ts

```

Use `HttpRes.fromWebRes(response)` to wrap a Web API `Response` produced elsewhere.

### Cookie management

`HttpRes` provides cookie helpers that mutate the response headers in place. Replacing or removing a cookie only touches that cookie, so other cookies and headers are preserved.

#### Setting cookies

```ts file=./samples/cookie-set.ts

```

Cookie settings control expiry, security, scope, priority, prefix, and partitioned storage.

> [!NOTE]
>
> See the [`CookieSetSettings`](/api/http-router/contracts/type-aliases/cookiesetsettings/) API docs for the settings type signature, fields, and defaults.

#### Removing cookies

```ts file=./samples/cookie-remove.ts

```

#### Checking if response has set a cookie

```ts file=./samples/cookie-has.ts

```

#### Stripping cookies from response

You can remove all cookies or a specific cookie from the response:

```ts file=./samples/cookie-strip.ts

```

### Middleware

Middleware receives `{ req, next }`. Calling `next()` passes control to the next middleware or the handler. A middleware can be a function or an invocable object (`IHttpMiddlewareObject`) — see [invocable objects](#using-invocable-objects-as-handlers-and-middleware).

> [!NOTE]
>
> See the [`HttpMiddlewareArgs`](/api/http-router/contracts/type-aliases/httpmiddlewareargs/) and [`IHttpMiddlewareObject`](/api/http-router/contracts/type-aliases/ihttpmiddlewareobject/) API docs for the middleware type signatures.

#### Shared middleware

Use the `use` method to register middleware that applies to **multiple routes** registered on the same router instance:

```ts file=./samples/shared-middleware.ts

```

#### Endpoint-specific middleware

Use the `middlewares` property on an endpoint definition to register middleware that runs **only for that specific endpoint**. This keeps middleware scoped and prevents it from affecting other routes:

```ts file=./samples/endpoint-middleware.ts

```

#### Middleware execution order

Middleware executes in the following order:

1. **Shared middlewares** (from `router.use()`) registered in order
2. **Endpoint-specific middlewares** (from `endpoint.middlewares`) registered in order
3. **Handler** innermost

Each middleware receives a `next` function. Calling `await next()` passes control to the next middleware in the chain. A middleware can short-circuit the chain by returning a response without calling `next()`.

## Patterns

### Handling file uploads

Uploaded files are accessed through the `files()` method. It returns an [`IHttpReqFiles`](/api/http-router/contracts/type-aliases/ihttpreqfiles/) value: an iterable of `[field, collection]` pairs with `get(field)`, `getOrFail(field)` and `has(field)` lookups:

```ts file=./samples/file-upload.ts

```

An `IHttpFileCollection` handles zero, one, or many files with the same API. `IHttpReqFiles.get(field)` returns `null` when the field has no uploads and `getOrFail(field)` throws `NotFoundFileHttpError`. `IHttpFileCollection.get(index)` and `first()` return `null` when out of bounds or empty, while `getOrFail(index)` and `firstOrFail()` throw `IndexOutOfBoundFileHttpError`.

> [!NOTE]
>
> Here is a complete list of methods for the [`IHttpFileCollection`](/api/http-router/contracts/type-aliases/ihttpfilecollection/) type.

Files are represented by [`IHttpFile`](/api/http-router/contracts/type-aliases/ihttpfile/), which exposes the file content access methods and properties.

> [!NOTE]
>
> Here is a complete list of methods and properties for the [`IHttpFile`](/api/http-router/contracts/type-aliases/ihttpfile/) type.

> [!TIP]
>
> For large uploads, the `withTempFileStorage` middleware from `eridu-tech/http-router/middlewares` parses multipart requests into an `ITempFileStorageAdapter` (such as `ToTempFileStorageAdapter`) and exposes file parts as `LazyFile` values, so uploads are not buffered in memory. See the [middleware docs](/docs/components/web/http_router/middlewares/).

### Validating request data

You can enforce runtime and compile-time type safety by passing [Standard Schema](https://standardschema.dev/) schemas directly to the request methods. When a schema rejects a value, the method throws the schema's `ValidationError`; the router converts it into a `400 HttpError` response at the boundary, so handlers, middleware and tests can catch `ValidationError` directly.

#### Validating cookies, params, and headers

The `cookies()`, `params()`, and `headers()` methods return a record of string values and accept a schema synchronously:

```ts file=./samples/validate-cookies-params-headers.ts

```

#### Validating search params and fields

The `searchParams()` and `fields()` methods return a record where each value can be a single string or an array of strings, and accept a schema for validation:

```ts file=./samples/validate-search-params-fields.ts

```

#### Validating the JSON body

The `json()` method parses the request body and validates it asynchronously:

```ts file=./samples/validate-json-body.ts

```

#### Validating uploaded files

Pass a record of file definitions to `req.files(schema)`. With a schema, only the declared fields are returned and uploads to undeclared file fields are rejected. Without a schema, a collection is returned for every form field, and fields without uploads have an empty collection.

Each field accepts a `FileDef`: a `StaticFileDef` (rules known ahead of time) or a `DynamicFileDef` (a function that inspects the uploaded collection, or `null` when there are no uploads):

```ts file=./samples/validate-uploaded-files.ts

```

`StaticFileDef` configures the accepted content type, file name, maximum file size, and optional, minimum, and maximum upload counts. `FileStringValidator` validates a string value and returns a `FileValidationResult`. `DynamicFileDef` receives the uploaded collection, or `null` when there are no uploads, and returns an error message or `null`.

> [!NOTE]
>
> See the [`FileDef`](/api/http-router/contracts/type-aliases/filedef/), [`StaticFileDef`](/api/http-router/contracts/type-aliases/staticfiledef/), [`DynamicFileDef`](/api/http-router/contracts/type-aliases/dynamicfiledef/), [`FileStringValidator`](/api/http-router/contracts/type-aliases/filestringvalidator/), and [`FileValidationResult`](/api/http-router/contracts/type-aliases/filevalidationresult/) API docs for their type signatures, fields, and defaults.

> [!NOTE]
>
> Validation failures throw `ValidationFileHttpError` (with per-field messages in `results`), `NotFoundFileHttpError` (with `fieldName`), or `IndexOutOfBoundFileHttpError` (with `fieldName` and `index`). The router converts each into a `400 HttpError`, carrying the field results in `details` for validation failures.

### Error handling

Errors thrown inside handlers or middleware propagate as a generic `500 Internal Server Error` response. To return structured HTTP errors with proper status codes and messages, use the `HttpError` class:

```ts file=./samples/http-error-handling.ts

```

### Testing

You can test the code by creating a standard web `Request` object and passing it to the `fetch` method of the `HttpRouter` class:

```ts file=./samples/testing-basic.ts

```

You can also use `HttpReq.test()` to build a request through a chainable, immutable builder:

```ts file=./samples/testing-http-req-test.ts

```

The builder starts as a `GET` request to the given path and offers `set*`, `add*` and `remove*` methods for the HTTP method, hostname, path params, search params, headers and cookies, plus `updateContext` for the request context and `setJson`, `setFormUrlEncoded`, `setFormData` and `setBody` for the body variants. It encodes the body, sets the matching `Content-Type`, builds the URL from the hostname and search params, and serializes cookies. Call `build()` to get the `IHttpReq`. `HttpReq.test(url)` returns a `TestHttpReqBuilder` whose hostname defaults to `https://test.local`. Every builder method returns a new builder, so partial setups can be shared safely.

> [!NOTE]
>
> See the [`HttpReq`](/api/http-router/core/classes/httpreq/) and [`TestHttpReqBuilder`](/api/http-router/core/classes/testhttpreqbuilder/) API docs for the method signatures and properties.

#### JSON body

```ts file=./samples/testing-json-body.ts

```

#### URL-encoded body

```ts file=./samples/testing-url-encoded-body.ts

```

#### Multipart form data body

`setFormData` generates the matching `multipart/form-data; boundary=...` header, so the request can be read back with `fields()`, `formData()` and `files()`:

```ts file=./samples/testing-multipart-body.ts

```

#### Custom body

```ts file=./samples/testing-custom-body.ts

```

### Using the context for request-scoped data

The request-scoped context is available on `req.context` and is useful for passing data between middleware and handlers:

```ts file=./samples/request-scoped-context.ts

```

You can also seed it in tests with `updateContext`:

```ts
const httpReq = HttpReq.test("/users/1")
    .updateContext((context) => context.add(USER, { id: "1" }))
    .build();
```

### Using invocable objects as handlers and middleware

Both handlers and middleware can be invocable objects (classes with an `invoke` method), which allows them to encapsulate state. This pattern is designed for seamless integration with dependency injection libraries, as most DI frameworks have first-class support for classes.

**Handler example** using `IHttpHandlerObject`:

```ts file=./samples/invocable-handler.ts

```

**Middleware example** using `IHttpMiddlewareObject`:

```ts file=./samples/invocable-middleware.ts

```

Winter TC middleware objects are invocable as well: `IWinterTcMiddlewareObject` can be passed to the `use()` helper and the router's `middlewares` setting alongside plain functions.

> [!NOTE]
>
> See the [`IWinterTcMiddlewareObject`](/api/http-router/contracts/type-aliases/iwintertcmiddlewareobject/) API docs for the contract type signature and method signature.

> [!NOTE]
>
> For further information about invocable objects, refer to the [`Invocable`](/docs/components/utilities/invocable/) documentation.

### Interoperability with Winter TC standard web request handlers

A Winter TC handler is a standard fetch handler function. Since `HttpRouter` endpoints expect the richer `HttpHandlerArgs` interface, you can use the `HttpRouter.fromWinterTcHandler()` static method to bridge the two seamlessly.

> [!NOTE]
>
> See the [`HttpHandlerArgs`](/api/http-router/contracts/type-aliases/httphandlerargs/) and [`WinterTcRequestHandler`](/api/http-router/contracts/type-aliases/wintertcrequesthandler/) API docs for their type signatures.

```ts file=./samples/winter-tc-handler.ts

```

The method internally passes `req.webReq` (the underlying Web API `Request`) to the Winter TC handler and converts the returned `Response` into an `IHttpRes` via `HttpRes.fromWebRes()`.

### Resolving the request through a proxy

`ProxyHttpReq` is an `IHttpReq` implementation that resolves the underlying request through a `get` callback on every access, forwarding every property, method and async iteration to the resolved request. Any resolver works, such as a container or an execution context:

> [!NOTE]
>
> See the [`ProxyHttpReqSettings`](/api/http-router/core/type-aliases/proxyhttpreqsettings/) API docs for the settings type signature.

```ts file=./samples/proxy-http-req.ts

```

Pair it with `ProxyHttpRouter` to resolve the router the same way; see [DI integration](/docs/components/web/http_router/http_router-di/).
