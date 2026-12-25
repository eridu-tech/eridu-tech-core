---
title: "DI Integration"
description: "The bindHttpFactory function turns a controller method into an HttpHandlerFn. This lets you keep HTTP handlers on injectable controller classes and reso..."
sidebar:
    label: "DI integration"
    order: 4
tags:
    - "httprouter"
    - "di"
    - "dependency-injection"
seo:
    title: "HttpRouter DI Integration"
    keywords:
        - "HttpRouter"
        - "DI"
        - "Dependency injection"
        - "bindHttpFactory"
        - "bindHttpMiddlewareFactory"
---

The [`ProxyHttpRouter`](/api/http-router/core/classes/proxyhttprouter/) class provides an [`IHttpRouter`](/api/http-router/contracts/type-aliases/ihttprouter/) resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback. [`bindHttpFactory`](/api/http-router/core/functions/bindhttpfactory/) and [`bindHttpMiddlewareFactory`](/api/http-router/core/functions/bindhttpmiddlewarefactory/) turn container-registered controllers and middlewares into request handlers.

## Initial configuration

### 1. Create the dependency injection container

```ts file=./samples/container.ts

```

### 2. Register the provider

[`httpBundleProvider`](/api/http-router/core/functions/httpbundleprovider/) registers the `httpRouter` and `httpReq` tokens in the container.

```ts file=./samples/http-providers.ts

```

### 3. Create the proxy

```ts file=./samples/proxy-http-router.ts

```

## Usage

The examples below are minimal. For full behavior and validation rules, see the [HttpRouter usage guide](/docs/components/web/http_router/http_router_usage/).

### 1. Registering endpoints

Register the controller in the container:

```ts file=./samples/users-controller.ts

```

Pass `bindHttp(Controller, "methodName")` wherever a handler is accepted:

```ts file=./samples/bind-http-factory-endpoint.ts

```

### 2. Inside route groups

The bound handler is a regular handler, so it can be registered inside route groups:

```ts file=./samples/bind-http-factory-with-group.ts

```

### 3. Binding middlewares

The `bindHttpMiddlewareFactory` function turns a middleware registered in the container into an [`HttpMiddlewareFn`](/api/http-router/contracts/type-aliases/httpmiddlewarefn/), so middlewares can be classes or values with their own dependencies instead of hand-wired instances.

`bindHttpMiddlewareFactory(container)` returns a binder that accepts the token of the middleware to resolve. For each request, the binder:

1. Resolves the middleware with [`container.resolveOrFail(token)`](/docs/components/foundation/di/#resolve_or_fail), so the middleware follows the lifetime of its registration.
2. Invokes the middleware with the [middleware arguments](/docs/components/web/http_router/http_router_usage/#middleware) (`req` and `next`).
3. Throws `UnexpectedError` when the resolved middleware is not invocable.

Both middleware functions and invocable objects (values with an `invoke` method) are supported.

> [!NOTE]
>
> See the [`bindHttpMiddlewareFactory`](/api/http-router/core/functions/bindhttpmiddlewarefactory/) API docs for the function signature.

Register the middleware in the container:

```ts file=./samples/middleware.ts

```

Then pass `bindHttpMiddleware(token)` wherever a middleware is accepted — to `router.use()` for shared middleware:

```ts file=./samples/bind-http-middleware-factory.ts

```

Or to the `middlewares` of a single endpoint:

```ts file=./samples/bind-http-middleware-factory-endpoint.ts

```

`bindHttpFactory` and `bindHttpMiddlewareFactory` are re-exported from `eridu-tech/http-router`. The `eridu-tech/http-router/di` entrypoint still works for them.

### 4. `ProxyHttpRouter`

`ProxyHttpRouter` is an [`IHttpRouter`](/api/http-router/contracts/type-aliases/ihttprouter/) implementation that resolves the underlying router through a `get` callback on every operation, so it can be registered and used with the container's configured lifetimes:

```ts file=./samples/proxy-http-router.ts

```

`get` is a plain function called on every operation. Registration methods apply to the router resolved at that moment and return the proxy for chaining, while `fetch` resolves the router at request time. Because `get` runs on every operation, register the router service with a singleton lifetime when possible.

> [!NOTE]
>
> See the [`ProxyHttpRouterSettings`](/api/http-router/core/type-aliases/proxyhttproutersettings/) and [`ProxyHttpReqSettings`](/api/http-router/core/type-aliases/proxyhttpreqsettings/) API docs for the settings type signatures and the [`ProxyResolverSettings`](/api/utilities/contracts/type-aliases/proxyresolversettings/) type they build on.

## Further information

For further information refer to [`http-router`](/api/http-router/) API docs.
