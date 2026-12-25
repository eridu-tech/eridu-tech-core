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

The `bindHttpFactory` function turns a controller method into an [`HttpHandlerFn`](/api/http-router/contracts/type-aliases/httphandlerfn/). This lets you keep HTTP handlers on injectable controller classes and resolve them from a [DI container](/docs/components/foundation/di/) for every request, instead of wiring handler functions to service instances manually.

`bindHttpFactory(container)` returns a binder that accepts the token of the controller to resolve and the name of the handler method to invoke.

> [!NOTE]
>
> See the [`bindHttpFactory`](/api/http-router/core/functions/bindhttpfactory/) API docs for the function signature.

For each request, the binder:

1. Resolves the controller with [`container.resolveOrFail(token)`](/docs/components/foundation/di/#resolve_or_fail), so the controller follows the lifetime of its registration.
2. Invokes the bound method with the [handler arguments](/docs/components/web/http_router/http_router_usage/#handler-arguments).
3. Throws `UnexpectedError` when the resolved member is not invocable.

> [!NOTE]
>
> Declare handler methods as **arrow function properties** so `this` stays bound to the controller instance when the binder invokes them.

## Initial configuration

Set up the container, the router, and the binder created with `bindHttpFactory`:

```ts file=./samples/container.ts

```

Then define the controller and register it in the container:

```ts file=./samples/users-controller.ts

```

## Provider functions

`eridu-tech/http-router` exports provider functions that register the router and a request-bound request in a container:

| Provider function    | Registered tokens       | Notes                                                                                                                                                                                                                                                                                                                                                              |
| -------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `httpRouterProvider` | `httpRouter`            | Registers an `HttpRouter`. `executionContext` is a DI token; the remaining settings match `HttpRouterSettings`.                                                                                                                                                                                                                                                    |
| `httpReqProvider`    | `httpReq`               | Registers a `ProxyHttpReq` that reads the active request from the execution context on each access. After container init it registers middleware on the router that stores each incoming request in the execution context; reading the proxy while no request is active throws `NotFoundExecutionContextError`. `executionContext` and `httpRouter` are DI tokens. |
| `httpBundleProvider` | `httpRouter`, `httpReq` | Registers both providers and wires the router token into the request provider.                                                                                                                                                                                                                                                                                     |

```ts file=./samples/http-providers.ts

```

## Usage

### Registering endpoints

Pass `bindHttp(Controller, "methodName")` wherever a handler is accepted:

```ts file=./samples/bind-http-factory-endpoint.ts

```

### Inside route groups

The bound handler is a regular handler, so it can be registered inside route groups:

```ts file=./samples/bind-http-factory-with-group.ts

```

### Binding middlewares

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

## ProxyHttpRouter

`ProxyHttpRouter` is an [`IHttpRouter`](/api/http-router/contracts/type-aliases/ihttprouter/) implementation that resolves the underlying router through a `get` callback on every operation, so it can be registered and used with the container's configured lifetimes:

```ts file=./samples/proxy-http-router.ts

```

`get` is a plain function called on every operation. Registration methods apply to the router resolved at that moment and return the proxy for chaining, while `fetch` resolves the router at request time. Because `get` runs on every operation, register the router service with a singleton lifetime when possible.

> [!NOTE]
>
> See the [`ProxyHttpRouterSettings`](/api/http-router/core/type-aliases/proxyhttproutersettings/) and [`ProxyHttpReqSettings`](/api/http-router/core/type-aliases/proxyhttpreqsettings/) API docs for the settings type signatures and the [`ProxyResolverSettings`](/api/utilities/contracts/type-aliases/proxyresolversettings/) type they build on.

## Further information

For further information refer to:

- [`eridu-tech/http-router`](/api/http-router/core/) API docs.
- [DI Container usage](/docs/components/foundation/di/) for the container lifecycle and registration methods.
