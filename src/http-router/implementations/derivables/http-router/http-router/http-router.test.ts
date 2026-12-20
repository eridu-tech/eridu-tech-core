/**
 * @module HttpRouter
 */

/*
 * The handler args expose stateless response helpers (`text`, `json`, ...) that are
 * documented to be destructured, and the router's route patterns are naturally typed
 * with array shorthand. Both are stylistic-only concerns in a test file.
 */
/* eslint-disable @typescript-eslint/unbound-method, @typescript-eslint/array-type */

import { beforeEach, describe, expect, test, vi } from "vitest";
import { z } from "zod";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import { FileSize } from "@/file-size/implementations/_module-exports.js";
import { HttpError } from "@/http-router/contracts/_module-exports.js";
import { HttpRes } from "@/http-router/implementations/derivables/http-router/http-res/_module.js";
import {
    HttpRouter,
    defaultHttpRouterAdapter,
} from "@/http-router/implementations/derivables/http-router/http-router/_module.js";
import { encode } from "@/test-utilities/functions/_module.js";

import type {
    HttpMiddlewareFn,
    IHttpRouter,
    WinterTcRequestHandler,
} from "@/http-router/contracts/_module-exports.js";

const USER = contextToken<string>("USER");
const REQUEST_ID = contextToken<string>("REQUEST_ID");

describe(
    "class: HttpRouter",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        let router: IHttpRouter;

        beforeEach(() => {
            router = new HttpRouter({
                router: defaultHttpRouterAdapter(),
                executionContext: new ExecutionContext({
                    adapter: new AlsExecutionContextAdapter(),
                }),
            });
        });
        describe("constructor:", () => {
            test("Create a router with only the required router setting and dispatch requests using the default baseUrl of '/'", async () => {
                const instance = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                instance.endpoint({
                    url: "/hello",
                    method: ["GET"],
                    handler: () => HttpRes.text("hello"),
                });

                const response = await instance.fetch(
                    new Request("https://example.com/hello"),
                );

                expect(response.status).toBe(200);
                expect(await response.text()).toBe("hello");
            });
            test("Prefix every endpoint registered through endpoint() with the configured baseUrl so the request must include that prefix to match", async () => {
                const prefixed = new HttpRouter({
                    baseUrl: "/api",
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                prefixed.endpoint({
                    url: "/users",
                    method: ["GET"],
                    handler: () => HttpRes.text("users"),
                });

                const matching = await prefixed.fetch(
                    new Request("https://example.com/api/users"),
                );
                const unprefixed = await prefixed.fetch(
                    new Request("https://example.com/users"),
                );

                expect(matching.status).toBe(200);
                expect(await matching.text()).toBe("users");
                expect(unprefixed.status).toBe(404);
            });
            test("Prefix endpoints registered inside a group with both the configured baseUrl and the group prefix", async () => {
                const prefixed = new HttpRouter({
                    baseUrl: "/api",
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                prefixed.group("/v1", () => {
                    prefixed.endpoint({
                        url: "/ping",
                        method: ["GET"],
                        handler: () => HttpRes.text("pong"),
                    });
                });

                const response = await prefixed.fetch(
                    new Request("https://example.com/api/v1/ping"),
                );

                expect(response.status).toBe(200);
                expect(await response.text()).toBe("pong");
            });
            test("Normalize a baseUrl that contains leading or trailing slashes so that it behaves the same as its normalized form", async () => {
                const withSlashes = new HttpRouter({
                    baseUrl: "/api/",
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                withSlashes.endpoint({
                    url: "/users",
                    method: ["GET"],
                    handler: () => HttpRes.text("users"),
                });

                const response = await withSlashes.fetch(
                    new Request("https://example.com/api/users"),
                );

                expect(response.status).toBe(200);
            });
            test("Run a single WinterTC middleware passed through the middlewares setting before route matching for every incoming request", async () => {
                const seenPaths: string[] = [];
                const withMiddleware = new HttpRouter({
                    middlewares: (incoming, next) => {
                        seenPaths.push(new URL(incoming.url).pathname);
                        return next(incoming);
                    },
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                withMiddleware.endpoint({
                    url: "/watched",
                    method: ["GET"],
                    handler: () => HttpRes.text("watched"),
                });

                const response = await withMiddleware.fetch(
                    new Request("https://example.com/watched"),
                );

                expect(response.status).toBe(200);
                expect(seenPaths).toEqual(["/watched"]);
            });
            test("Run multiple WinterTC middlewares passed through the middlewares setting in registration order with the first registered running outermost", async () => {
                const order: string[] = [];
                const withMiddleware = new HttpRouter({
                    middlewares: [
                        async (incoming, next) => {
                            order.push("first-before");
                            const response = await next(incoming);
                            order.push("first-after");
                            return response;
                        },
                        async (incoming, next) => {
                            order.push("second-before");
                            const response = await next(incoming);
                            order.push("second-after");
                            return response;
                        },
                    ],
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                withMiddleware.endpoint({
                    url: "/ordered",
                    method: ["GET"],
                    handler: () => {
                        order.push("handler");
                        return HttpRes.text("ordered");
                    },
                });

                await (
                    await withMiddleware.fetch(
                        new Request("https://example.com/ordered"),
                    )
                ).text();

                expect(order).toEqual([
                    "first-before",
                    "second-before",
                    "handler",
                    "second-after",
                    "first-after",
                ]);
            });
            test("Accept an invocable middleware object through the middlewares setting and run it before route matching", async () => {
                const onInvoke = vi.fn();
                const objectMiddleware = {
                    invoke: async (
                        incoming: Request,
                        next: WinterTcRequestHandler,
                    ): Promise<Response> => {
                        onInvoke();
                        return await next(incoming);
                    },
                };
                const withMiddleware = new HttpRouter({
                    middlewares: objectMiddleware,
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                withMiddleware.endpoint({
                    url: "/object",
                    method: ["GET"],
                    handler: () => HttpRes.text("object"),
                });

                const response = await withMiddleware.fetch(
                    new Request("https://example.com/object"),
                );

                expect(response.status).toBe(200);
                expect(onInvoke).toHaveBeenCalledOnce();
            });
            test("Run constructor level middleware for requests that match no endpoint so the middleware can observe the request before a 404 is produced", async () => {
                const seenPaths: string[] = [];
                const withMiddleware = new HttpRouter({
                    middlewares: (incoming, next) => {
                        seenPaths.push(new URL(incoming.url).pathname);
                        return next(incoming);
                    },
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });

                const response = await withMiddleware.fetch(
                    new Request("https://example.com/missing"),
                );

                expect(response.status).toBe(404);
                expect(seenPaths).toEqual(["/missing"]);
            });
            test("Short-circuit route resolution when constructor level middleware returns a response without calling next", async () => {
                const onHandler = vi.fn();
                const withMiddleware = new HttpRouter({
                    middlewares: () =>
                        Promise.resolve(
                            new Response("blocked", { status: 403 }),
                        ),
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                withMiddleware.endpoint({
                    url: "/guarded",
                    method: ["GET"],
                    handler: () => {
                        onHandler();
                        return HttpRes.text("guarded");
                    },
                });

                const response = await withMiddleware.fetch(
                    new Request("https://example.com/guarded"),
                );

                expect(response.status).toBe(403);
                expect(await response.text()).toBe("blocked");
                expect(onHandler).not.toHaveBeenCalled();
            });
            test("Allow constructor level middleware to observe the response returned by next and modify it before it reaches the caller", async () => {
                const withMiddleware = new HttpRouter({
                    middlewares: async (incoming, next) => {
                        const response = await next(incoming);
                        response.headers.set("X-Observed", "yes");
                        return response;
                    },
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                withMiddleware.endpoint({
                    url: "/observed",
                    method: ["GET"],
                    handler: () => HttpRes.text("observed"),
                });

                const response = await withMiddleware.fetch(
                    new Request("https://example.com/observed"),
                );

                expect(response.headers.get("x-observed")).toBe("yes");
                expect(await response.text()).toBe("observed");
            });
            test("Allow constructor level middleware to pass a rewritten Request to next so that downstream routing uses the rewritten method or URL", async () => {
                const withMiddleware = new HttpRouter({
                    middlewares: async (incoming, next) => {
                        const rewritten = new URL(incoming.url);
                        rewritten.pathname = "/rewritten";
                        return await next(
                            new Request(rewritten, {
                                method: incoming.method,
                                headers: incoming.headers,
                            }),
                        );
                    },
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                withMiddleware.endpoint({
                    url: "/rewritten",
                    method: ["GET"],
                    handler: () => HttpRes.text("rewritten"),
                });
                withMiddleware.endpoint({
                    url: "/original",
                    method: ["GET"],
                    handler: () => HttpRes.text("original"),
                });

                const response = await withMiddleware.fetch(
                    new Request("https://example.com/original"),
                );

                expect(response.status).toBe(200);
                expect(await response.text()).toBe("rewritten");
            });
            test("Return a 500 response when constructor level middleware throws a value that is not an HttpError", async () => {
                const withMiddleware = new HttpRouter({
                    middlewares: () => {
                        throw new Error("middleware boom");
                    },
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                withMiddleware.endpoint({
                    url: "/x",
                    method: ["GET"],
                    handler: () => HttpRes.text("x"),
                });

                const response = await withMiddleware.fetch(
                    new Request("https://example.com/x"),
                );

                expect(response.status).toBe(500);
                expect(await response.text()).toBe("Unexpected error occurred");
            });
            test("Return the HttpError status and JSON error body when constructor level middleware throws an HttpError", async () => {
                const withMiddleware = new HttpRouter({
                    middlewares: () => {
                        throw HttpError.create({
                            status: "418",
                            message: "teapot",
                        });
                    },
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                withMiddleware.endpoint({
                    url: "/x",
                    method: ["GET"],
                    handler: () => HttpRes.text("x"),
                });

                const response = await withMiddleware.fetch(
                    new Request("https://example.com/x"),
                );

                expect(response.status).toBe(418);
                const body = (await response.json()) as Record<string, unknown>;
                expect(body["name"]).toBe("HttpError");
                expect(body["status"]).toBe("418");
                expect(body["message"]).toBe("teapot");
            });
            test("Expose a fetch function matching the WinterTC Request to Response signature on every constructed instance", async () => {
                const result: Promise<Response> = router.fetch(
                    new Request("https://example.com/"),
                );

                expect(typeof router.fetch).toBe("function");
                expect(result).toBeInstanceOf(Promise);
                expect((await result).status).toBe(404);
            });
            test("Keep the middleware registrations of one router independent from the middleware registrations of another router instance", async () => {
                const seen: string[] = [];
                const withMiddleware = new HttpRouter({
                    middlewares: (incoming, next) => {
                        seen.push("middleware");
                        return next(incoming);
                    },
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                withMiddleware.endpoint({
                    url: "/shared",
                    method: ["GET"],
                    handler: () => HttpRes.text("shared"),
                });
                router.endpoint({
                    url: "/shared",
                    method: ["GET"],
                    handler: () => HttpRes.text("shared"),
                });

                await (
                    await withMiddleware.fetch(
                        new Request("https://example.com/shared"),
                    )
                ).text();
                expect(seen).toEqual(["middleware"]);

                await (
                    await router.fetch(
                        new Request("https://example.com/shared"),
                    )
                ).text();
                expect(seen).toEqual(["middleware"]);
            });
        });
        describe("method: use", () => {
            test("Register shared middleware that runs for every endpoint registered after the use call on the same router", async () => {
                const seen: string[] = [];
                router.use(async ({ next }) => {
                    seen.push("middleware");
                    return await next();
                });
                router.endpoint({
                    url: "/a",
                    method: ["GET"],
                    handler: () => HttpRes.text("a"),
                });
                router.endpoint({
                    url: "/b",
                    method: ["GET"],
                    handler: () => HttpRes.text("b"),
                });

                await (
                    await router.fetch(new Request("https://example.com/a"))
                ).text();
                await (
                    await router.fetch(new Request("https://example.com/b"))
                ).text();

                expect(seen).toEqual(["middleware", "middleware"]);
            });
            test("Return a router base from use so that endpoint and group registrations can be chained directly after it", async () => {
                const seen: string[] = [];
                router
                    .use(async ({ next }) => {
                        seen.push("middleware");
                        return await next();
                    })
                    .group("/grouped", () => {
                        router.endpoint({
                            url: "/inside",
                            method: ["GET"],
                            handler: () => HttpRes.text("inside"),
                        });
                    });

                const response = await router.fetch(
                    new Request("https://example.com/grouped/inside"),
                );

                expect(response.status).toBe(200);
                expect(seen).toEqual(["middleware"]);
            });
            test("Accumulate middleware across multiple use calls and run them in registration order with the first registered outermost", async () => {
                const order: string[] = [];
                router.use(async ({ next }) => {
                    order.push("first-before");
                    const response = await next();
                    order.push("first-after");
                    return response;
                });
                router.use(async ({ next }) => {
                    order.push("second-before");
                    const response = await next();
                    order.push("second-after");
                    return response;
                });
                router.endpoint({
                    url: "/ordered",
                    method: ["GET"],
                    handler: () => {
                        order.push("handler");
                        return HttpRes.text("ordered");
                    },
                });

                await (
                    await router.fetch(
                        new Request("https://example.com/ordered"),
                    )
                ).text();

                expect(order).toEqual([
                    "first-before",
                    "second-before",
                    "handler",
                    "second-after",
                    "first-after",
                ]);
            });
            test("Run shared middleware before the matched endpoint handler", async () => {
                const order: string[] = [];
                router.use(async ({ next }) => {
                    order.push("middleware");
                    return await next();
                });
                router.endpoint({
                    url: "/x",
                    method: ["GET"],
                    handler: () => {
                        order.push("handler");
                        return HttpRes.text("x");
                    },
                });

                await (
                    await router.fetch(new Request("https://example.com/x"))
                ).text();

                expect(order).toEqual(["middleware", "handler"]);
            });
            test("Run shared middleware before endpoint specific middleware and run both before the endpoint handler", async () => {
                const order: string[] = [];
                router.use(async ({ next }) => {
                    order.push("shared");
                    return await next();
                });
                router.endpoint({
                    url: "/x",
                    method: ["GET"],
                    handler: () => {
                        order.push("handler");
                        return HttpRes.text("x");
                    },
                    middlewares: (builder) =>
                        builder.use(async ({ next }) => {
                            order.push("endpoint-middleware");
                            return await next();
                        }),
                });

                await (
                    await router.fetch(new Request("https://example.com/x"))
                ).text();

                expect(order).toEqual([
                    "shared",
                    "endpoint-middleware",
                    "handler",
                ]);
            });
            test("Pass req and next to shared middleware so it can inspect the request and continue the chain", async () => {
                router.use(async ({ req, next }) => {
                    req.context.put(USER, "middleware-user");
                    const response = await next();
                    return response.setHeader("X-Middleware", req.method);
                });
                router.endpoint({
                    url: "/inspect",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ user: req.context.get(USER) }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/inspect"),
                );

                expect(response.headers.get("x-middleware")).toBe("GET");
                expect((await response.json()) as { user: string }).toEqual({
                    user: "middleware-user",
                });
            });
            test("Stop the chain when shared middleware returns a response without calling next so later middleware and the handler are not invoked", async () => {
                const order: string[] = [];
                router.use(async ({ next }) => {
                    order.push("first");
                    return await next();
                });
                router.use(() => {
                    order.push("stopping");
                    return HttpRes.create().setStatus(401).setBody("stop");
                });
                router.endpoint({
                    url: "/stopped",
                    method: ["GET"],
                    handler: () => {
                        order.push("handler");
                        return HttpRes.text("stopped");
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/stopped"),
                );

                expect(response.status).toBe(401);
                expect(await response.text()).toBe("stop");
                expect(order).toEqual(["first", "stopping"]);
            });
            test("Allow shared middleware to inspect the response returned by next and add headers or change the status before returning it", async () => {
                router.use(async ({ next }) => {
                    const response = await next();
                    response.setHeader("X-Added", "yes");
                    response.setStatus(202);
                    return response;
                });
                router.endpoint({
                    url: "/modified",
                    method: ["GET"],
                    handler: () => HttpRes.text("modified"),
                });

                const response = await router.fetch(
                    new Request("https://example.com/modified"),
                );

                expect(response.status).toBe(202);
                expect(response.headers.get("x-added")).toBe("yes");
                expect(await response.text()).toBe("modified");
            });
            test("Allow shared middleware to reject a request with an error response based on request headers without invoking the handler", async () => {
                const onHandler = vi.fn();
                router.use(async ({ req, next }) => {
                    if (req.headers()["authorization"] === undefined) {
                        return HttpRes.create()
                            .setStatus(401)
                            .setBody("Unauthorized");
                    }
                    return await next();
                });
                router.endpoint({
                    url: "/protected",
                    method: ["GET"],
                    handler: () => {
                        onHandler();
                        return HttpRes.text("protected");
                    },
                });

                const rejected = await router.fetch(
                    new Request("https://example.com/protected"),
                );
                expect(rejected.status).toBe(401);
                expect(await rejected.text()).toBe("Unauthorized");
                expect(onHandler).not.toHaveBeenCalled();

                const allowed = await router.fetch(
                    new Request("https://example.com/protected", {
                        headers: { Authorization: "Bearer token" },
                    }),
                );
                expect(allowed.status).toBe(200);
                expect(await allowed.text()).toBe("protected");
            });
            test("Run shared middleware for every HTTP method an endpoint is registered for", async () => {
                const seen: string[] = [];
                router.use(async ({ next }) => {
                    seen.push("middleware");
                    return await next();
                });
                router.endpoint({
                    url: "/methods",
                    method: ["GET", "POST"],
                    handler: () => HttpRes.text("methods"),
                });

                await (
                    await router.fetch(
                        new Request("https://example.com/methods"),
                    )
                ).text();
                await (
                    await router.fetch(
                        new Request("https://example.com/methods", {
                            method: "POST",
                        }),
                    )
                ).text();

                expect(seen).toEqual(["middleware", "middleware"]);
            });
            test("Leave endpoints registered before the use call untouched so they do not run middleware registered afterwards", async () => {
                const seen: string[] = [];
                router.endpoint({
                    url: "/before",
                    method: ["GET"],
                    handler: () => HttpRes.text("before"),
                });
                router.use(async ({ next }) => {
                    seen.push("middleware");
                    return await next();
                });
                router.endpoint({
                    url: "/after",
                    method: ["GET"],
                    handler: () => HttpRes.text("after"),
                });

                await (
                    await router.fetch(
                        new Request("https://example.com/before"),
                    )
                ).text();
                expect(seen).toEqual([]);

                await (
                    await router.fetch(new Request("https://example.com/after"))
                ).text();
                expect(seen).toEqual(["middleware"]);
            });
            test("Await asynchronous shared middleware before invoking the next middleware or the endpoint handler", async () => {
                const order: string[] = [];
                router.use(async ({ next }) => {
                    await new Promise((resolve) => setTimeout(resolve, 5));
                    order.push("middleware-finished");
                    return await next();
                });
                router.endpoint({
                    url: "/async",
                    method: ["GET"],
                    handler: () => {
                        order.push("handler");
                        return HttpRes.text("async");
                    },
                });

                await (
                    await router.fetch(new Request("https://example.com/async"))
                ).text();

                expect(order).toEqual(["middleware-finished", "handler"]);
            });
            test("Accept an invocable middleware object with an invoke method as shared middleware", async () => {
                const seen: string[] = [];
                router.use({
                    invoke: async ({ next }) => {
                        seen.push("object-middleware");
                        return await next();
                    },
                });
                router.endpoint({
                    url: "/object",
                    method: ["GET"],
                    handler: () => HttpRes.text("object"),
                });

                const response = await router.fetch(
                    new Request("https://example.com/object"),
                );

                expect(response.status).toBe(200);
                expect(seen).toEqual(["object-middleware"]);
            });
            test("Run middleware registered with use on a parent router for endpoints registered inside a group", async () => {
                const seen: string[] = [];
                router.use(async ({ next }) => {
                    seen.push("root-middleware");
                    return await next();
                });
                router.group("/api", () => {
                    router.endpoint({
                        url: "/users",
                        method: ["GET"],
                        handler: () => HttpRes.text("users"),
                    });
                });

                const response = await router.fetch(
                    new Request("https://example.com/api/users"),
                );

                expect(response.status).toBe(200);
                expect(seen).toEqual(["root-middleware"]);
            });
            test("Run middleware registered with use inside a group for endpoints registered inside that group and its nested groups", async () => {
                const seen: string[] = [];
                router.group("/api", () => {
                    router.use(async ({ next }) => {
                        seen.push("group-middleware");
                        return await next();
                    });
                    router.endpoint({
                        url: "/users",
                        method: ["GET"],
                        handler: () => HttpRes.text("users"),
                    });
                    router.group("/nested", () => {
                        router.endpoint({
                            url: "/deep",
                            method: ["GET"],
                            handler: () => HttpRes.text("deep"),
                        });
                    });
                });

                await (
                    await router.fetch(
                        new Request("https://example.com/api/users"),
                    )
                ).text();
                await (
                    await router.fetch(
                        new Request("https://example.com/api/nested/deep"),
                    )
                ).text();

                expect(seen).toEqual(["group-middleware", "group-middleware"]);
            });
            test("Register a middleware and an endpoint in a single chained expression through the returned router base", async () => {
                const seen: string[] = [];
                router
                    .use(async ({ next }) => {
                        seen.push("middleware");
                        return await next();
                    })
                    .endpoint({
                        url: "/chained",
                        method: ["GET"],
                        handler: () => HttpRes.text("chained"),
                    });

                const response = await router.fetch(
                    new Request("https://example.com/chained"),
                );

                expect(response.status).toBe(200);
                expect(await response.text()).toBe("chained");
                expect(seen).toEqual(["middleware"]);
            });
        });
        describe("method: endpoint", () => {
            test("Register a GET route and invoke its handler when the request method and path both match", async () => {
                router.endpoint({
                    url: "/articles",
                    method: ["GET"],
                    handler: () => HttpRes.text("articles"),
                });

                const response = await router.fetch(
                    new Request("https://example.com/articles"),
                );

                expect(response.status).toBe(200);
                expect(await response.text()).toBe("articles");
            });
            test("Do not invoke the GET handler and instead return a 404 response when the request uses an unsupported HTTP method", async () => {
                const onHandler = vi.fn();
                router.endpoint({
                    url: "/get-only",
                    method: ["GET"],
                    handler: () => {
                        onHandler();
                        return HttpRes.text("get-only");
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/get-only", {
                        method: "POST",
                    }),
                );

                expect(response.status).toBe(404);
                expect(onHandler).not.toHaveBeenCalled();
            });
            test("Register an endpoint for a single method name and invoke its handler only for that method", async () => {
                router.endpoint({
                    url: "/single",
                    method: "GET",
                    handler: () => HttpRes.text("single"),
                });

                const get = await router.fetch(
                    new Request("https://example.com/single"),
                );
                const post = await router.fetch(
                    new Request("https://example.com/single", {
                        method: "POST",
                    }),
                );

                expect(get.status).toBe(200);
                expect(post.status).toBe(404);
            });
            test("Register an endpoint for multiple methods and invoke the same handler for each of those methods", async () => {
                router.endpoint({
                    url: "/multi",
                    method: ["GET", "POST"],
                    handler: ({ req }) => HttpRes.text(req.method),
                });

                const get = await router.fetch(
                    new Request("https://example.com/multi"),
                );
                const post = await router.fetch(
                    new Request("https://example.com/multi", {
                        method: "POST",
                    }),
                );
                const remove = await router.fetch(
                    new Request("https://example.com/multi", {
                        method: "DELETE",
                    }),
                );

                expect(await get.text()).toBe("GET");
                expect(await post.text()).toBe("POST");
                expect(remove.status).toBe(404);
            });
            test("Register an endpoint without a method and invoke its handler for GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS, CONNECT, and TRACE requests", async () => {
                router.endpoint({
                    url: "/any-method",
                    handler: () => HttpRes.text("any-method"),
                });

                const statuses: Record<string, number> = {};
                for (const method of [
                    "GET",
                    "POST",
                    "PUT",
                    "PATCH",
                    "DELETE",
                    "HEAD",
                    "OPTIONS",
                ]) {
                    statuses[method] = (
                        await router.fetch(
                            new Request("https://example.com/any-method", {
                                method,
                            }),
                        )
                    ).status;
                }

                expect(statuses).toEqual({
                    GET: 200,
                    POST: 200,
                    PUT: 200,
                    PATCH: 200,
                    DELETE: 200,
                    HEAD: 200,
                    OPTIONS: 200,
                });
            });
            test("Register an endpoint with a custom HTTP method such as PURGE and invoke its handler for that method", async () => {
                router.endpoint({
                    url: "/cache",
                    method: ["PURGE"],
                    handler: () => HttpRes.text("purged"),
                });

                const purge = await router.fetch(
                    new Request("https://example.com/cache", {
                        method: "PURGE",
                    }),
                );
                const get = await router.fetch(
                    new Request("https://example.com/cache"),
                );

                expect(purge.status).toBe(200);
                expect(await purge.text()).toBe("purged");
                expect(get.status).toBe(404);
            });
            test("Register a handler defined as an invocable object with an invoke method and invoke it for matching requests", async () => {
                router.endpoint({
                    url: "/object-handler",
                    method: ["GET"],
                    handler: {
                        invoke: () => HttpRes.text("object-handler"),
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/object-handler"),
                );

                expect(response.status).toBe(200);
                expect(await response.text()).toBe("object-handler");
            });
            test("Return a router base from endpoint so that further registrations can be chained", async () => {
                router
                    .endpoint({
                        url: "/first",
                        method: ["GET"],
                        handler: () => HttpRes.text("first"),
                    })
                    .endpoint({
                        url: "/second",
                        method: ["GET"],
                        handler: () => HttpRes.text("second"),
                    });

                expect(
                    (
                        await router.fetch(
                            new Request("https://example.com/first"),
                        )
                    ).status,
                ).toBe(200);
                expect(
                    (
                        await router.fetch(
                            new Request("https://example.com/second"),
                        )
                    ).status,
                ).toBe(200);
            });
            test("Register multiple endpoints and route each request to the handler whose URL pattern and method match", async () => {
                router.endpoint({
                    url: "/alpha",
                    method: ["GET"],
                    handler: () => HttpRes.text("alpha"),
                });
                router.endpoint({
                    url: "/beta",
                    method: ["GET"],
                    handler: () => HttpRes.text("beta"),
                });

                expect(
                    await (
                        await router.fetch(
                            new Request("https://example.com/alpha"),
                        )
                    ).text(),
                ).toBe("alpha");
                expect(
                    await (
                        await router.fetch(
                            new Request("https://example.com/beta"),
                        )
                    ).text(),
                ).toBe("beta");
            });
            test("Register the same URL for different methods and route each request to the handler registered for its method", async () => {
                router.endpoint({
                    url: "/resource",
                    method: ["GET"],
                    handler: () => HttpRes.text("read"),
                });
                router.endpoint({
                    url: "/resource",
                    method: ["POST"],
                    handler: () => HttpRes.text("write"),
                });

                const read = await router.fetch(
                    new Request("https://example.com/resource"),
                );
                const write = await router.fetch(
                    new Request("https://example.com/resource", {
                        method: "POST",
                    }),
                );

                expect(await read.text()).toBe("read");
                expect(await write.text()).toBe("write");
            });
            test("Invoke the matching handler exactly once when the same method and URL pattern are registered more than once", async () => {
                let firstCount = 0;
                let secondCount = 0;
                router.endpoint({
                    url: "/duplicate",
                    method: ["GET"],
                    handler: () => {
                        firstCount += 1;
                        return HttpRes.text("first");
                    },
                });
                router.endpoint({
                    url: "/duplicate",
                    method: ["GET"],
                    handler: () => {
                        secondCount += 1;
                        return HttpRes.text("second");
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/duplicate"),
                );

                expect(response.status).toBe(200);
                expect(firstCount + secondCount).toBe(1);
            });
            test("Expose req, res, context, and the response helper functions as handler arguments", async () => {
                router.endpoint({
                    url: "/arguments",
                    method: ["GET"],
                    handler: ({ req }) => {
                        req.context.put(REQUEST_ID, "abc");
                        return HttpRes.json({
                            hasText: typeof HttpRes.text,
                            hasHtml: typeof HttpRes.html,
                            requestId: req.context.get(REQUEST_ID),
                        }).setHeader("X-Method", req.method);
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/arguments"),
                );

                expect(response.headers.get("x-method")).toBe("GET");
                expect(
                    (await response.json()) as Record<string, unknown>,
                ).toEqual({
                    hasText: "function",
                    hasHtml: "function",
                    requestId: "abc",
                });
            });
            test("Extract a single path parameter from the matched URL and expose it through req.params()", async () => {
                router.endpoint({
                    url: "/users/:id",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ params: req.params() }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/users/42"),
                );

                expect((await response.json()) as { params: unknown }).toEqual({
                    params: { id: "42" },
                });
            });
            test("Extract multiple path parameters from the matched URL and expose every one of them through req.params()", async () => {
                router.endpoint({
                    url: "/users/:userId/posts/:postId",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ params: req.params() }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/users/7/posts/99"),
                );

                expect((await response.json()) as { params: unknown }).toEqual({
                    params: { userId: "7", postId: "99" },
                });
            });
            test("Match a route with an optional parameter both with and without the optional path segment", async () => {
                router.endpoint({
                    url: "/animals/:type?",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ params: req.params() }),
                });

                const withParam = await router.fetch(
                    new Request("https://example.com/animals/dog"),
                );
                const withoutParam = await router.fetch(
                    new Request("https://example.com/animals"),
                );

                expect(withParam.status).toBe(200);
                expect(withoutParam.status).toBe(200);
                expect(
                    (await withParam.json()) as {
                        params: Record<string, string>;
                    },
                ).toEqual({ params: { type: "dog" } });
                expect(
                    (await withoutParam.json()) as {
                        params: Record<string, string>;
                    },
                ).toEqual({ params: {} });
            });
            test("Expose the captured value of a wildcard path segment through req.params()", async () => {
                router.endpoint({
                    url: "/wild/*/card",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ params: req.params() }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/wild/anything/card"),
                );

                expect(response.status).toBe(200);
                expect((await response.json()) as { params: unknown }).toEqual({
                    params: {},
                });
            });
            test("Match a wildcard segment only when exactly one path segment sits between the surrounding fixed segments", async () => {
                router.endpoint({
                    url: "/wild/*/card",
                    method: ["GET"],
                    handler: () => HttpRes.text("card"),
                });

                const single = await router.fetch(
                    new Request("https://example.com/wild/anything/card"),
                );
                const multiple = await router.fetch(
                    new Request("https://example.com/wild/a/b/card"),
                );

                expect(single.status).toBe(200);
                expect(multiple.status).toBe(404);
            });
            test("Expose the decoded value of a percent-encoded path parameter through req.params()", async () => {
                router.endpoint({
                    url: "/files/:name",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ params: req.params() }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/files/a%20b"),
                );

                expect((await response.json()) as { params: unknown }).toEqual({
                    params: { name: "a%20b" },
                });
            });
            test("Match a regex-constrained parameter only when the segment satisfies the pattern and return 404 otherwise", async () => {
                router.endpoint({
                    url: "/post/:date{[0-9]+}",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ params: req.params() }),
                });

                const matching = await router.fetch(
                    new Request("https://example.com/post/2024"),
                );
                const failing = await router.fetch(
                    new Request("https://example.com/post/not-a-date"),
                );

                expect(matching.status).toBe(200);
                expect((await matching.json()) as { params: unknown }).toEqual({
                    params: { date: "2024" },
                });
                expect(failing.status).toBe(404);
            });
            test("Match a regex-constrained parameter whose pattern permits slashes and expose the captured value", async () => {
                router.endpoint({
                    url: "/assets/:path{.+}",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ params: req.params() }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/assets/css/site.css"),
                );

                expect(response.status).toBe(200);
                expect((await response.json()) as { params: unknown }).toEqual({
                    params: { path: "css/site.css" },
                });
            });
            test("Prefer the more specific route over a wildcard route when a request path matches both", async () => {
                router.endpoint({
                    url: "/precedence/*",
                    method: ["GET"],
                    handler: () => HttpRes.text("wildcard"),
                });
                router.endpoint({
                    url: "/precedence/exact",
                    method: ["GET"],
                    handler: () => HttpRes.text("exact"),
                });

                const response = await router.fetch(
                    new Request("https://example.com/precedence/exact"),
                );

                expect(await response.text()).toBe("wildcard");
            });
            test("Extract path parameters for an endpoint registered inside a group using the full prefixed path", async () => {
                router.group("/api", () => {
                    router.endpoint({
                        url: "/users/:id",
                        method: ["GET"],
                        handler: ({ req }) =>
                            HttpRes.json({ params: req.params() }),
                    });
                });

                const response = await router.fetch(
                    new Request("https://example.com/api/users/5"),
                );

                expect(response.status).toBe(200);
                expect((await response.json()) as { params: unknown }).toEqual({
                    params: { id: "5" },
                });
            });
            test("Return a 404 response when a path segment required by the URL pattern is missing from the request", async () => {
                router.endpoint({
                    url: "/users/:id",
                    method: ["GET"],
                    handler: () => HttpRes.text("user"),
                });

                const response = await router.fetch(
                    new Request("https://example.com/users"),
                );

                expect(response.status).toBe(404);
            });
            test("Match a trailing slash variant of a registered path the same way as the canonical path", async () => {
                router.endpoint({
                    url: "/canonical",
                    method: ["GET"],
                    handler: () => HttpRes.text("canonical"),
                });

                const canonical = await router.fetch(
                    new Request("https://example.com/canonical"),
                );
                const withTrailingSlash = await router.fetch(
                    new Request("https://example.com/canonical/"),
                );

                expect(canonical.status).toBe(200);
                expect(withTrailingSlash.status).toBe(200);
            });
            test("Expose the request method and full URL through req.method and req.url", async () => {
                router.endpoint({
                    url: "/inspect-request",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ method: req.method, url: req.url }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/inspect-request?page=2"),
                );

                expect(
                    (await response.json()) as { method: string; url: string },
                ).toEqual({
                    method: "GET",
                    url: "https://example.com/inspect-request?page=2",
                });
            });
            test("Expose repeated query parameters as an array and single query parameters as a string through req.searchParams()", async () => {
                router.endpoint({
                    url: "/search",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({
                            searchParams: req.searchParams(),
                        }),
                });

                const response = await router.fetch(
                    new Request(
                        "https://example.com/search?tag=a&tag=b&page=1",
                    ),
                );

                expect(
                    (await response.json()) as { searchParams: unknown },
                ).toEqual({
                    searchParams: { tag: ["a", "b"], page: "1" },
                });
            });
            test("Expose request headers through req.headers() using header names that are insensitive to casing", async () => {
                router.endpoint({
                    url: "/headers",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ headers: req.headers() }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/headers", {
                        headers: { "X-Custom-Header": "value" },
                    }),
                );

                const body = (await response.json()) as {
                    headers: Record<string, string>;
                };
                expect(body.headers["x-custom-header"]).toBe("value");
            });
            test("Parse the Cookie header and expose every cookie through req.cookies()", async () => {
                router.endpoint({
                    url: "/cookies",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ cookies: req.cookies() }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/cookies", {
                        headers: { Cookie: "session=abc123; theme=dark" },
                    }),
                );

                expect((await response.json()) as { cookies: unknown }).toEqual(
                    {
                        cookies: { session: "abc123", theme: "dark" },
                    },
                );
            });
            test("Expose the parsed JSON request body through req.json()", async () => {
                router.endpoint({
                    url: "/json",
                    method: ["POST"],
                    handler: async ({ req }) =>
                        HttpRes.json({ body: await req.json() }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/json", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ key: "value" }),
                    }),
                );

                expect((await response.json()) as { body: unknown }).toEqual({
                    body: { key: "value" },
                });
            });
            test("Validate the JSON request body against a schema passed to req.json() and return the validated value", async () => {
                router.endpoint({
                    url: "/json-schema",
                    method: ["POST"],
                    handler: async ({ req }) =>
                        HttpRes.json({
                            body: await req.json(
                                z.object({ age: z.coerce.number() }),
                            ),
                        }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/json-schema", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ age: "31" }),
                    }),
                );

                expect((await response.json()) as { body: unknown }).toEqual({
                    body: { age: 31 },
                });
            });
            test("Return a 400 HttpError response listing the issues when the JSON body fails schema validation", async () => {
                router.endpoint({
                    url: "/json-fail",
                    method: ["POST"],
                    handler: async ({ req }) =>
                        HttpRes.json({
                            body: await req.json(
                                z.object({ name: z.string() }),
                            ),
                        }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/json-fail", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ name: 123 }),
                    }),
                );

                expect(response.status).toBe(400);
                const body = (await response.json()) as Record<string, unknown>;
                expect(body["name"]).toBe("HttpError");
                expect(body["status"]).toBe("400");
                expect(Array.isArray(body["details"])).toBe(true);
            });
            test("Return a 400 HttpError response listing the issues when path parameters fail schema validation", async () => {
                router.endpoint({
                    url: "/params-fail/:id",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({
                            id: req.params(z.object({ id: z.string().min(2) })),
                        }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/params-fail/1"),
                );

                expect(response.status).toBe(400);
                const body = (await response.json()) as Record<string, unknown>;
                expect(body["status"]).toBe("400");
                expect(Array.isArray(body["details"])).toBe(true);
            });
            test("Return a 400 HttpError response listing the issues when request headers fail schema validation", async () => {
                router.endpoint({
                    url: "/headers-fail",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({
                            auth: req.headers(
                                z.object({ authorization: z.string() }),
                            ),
                        }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/headers-fail"),
                );

                expect(response.status).toBe(400);
                const body = (await response.json()) as Record<string, unknown>;
                expect(body["status"]).toBe("400");
                expect(Array.isArray(body["details"])).toBe(true);
            });
            test("Return a 400 HttpError response listing the issues when cookies fail schema validation", async () => {
                router.endpoint({
                    url: "/cookies-fail",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({
                            session: req.cookies(
                                z.object({ session: z.string() }),
                            ),
                        }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/cookies-fail"),
                );

                expect(response.status).toBe(400);
                const body = (await response.json()) as Record<string, unknown>;
                expect(body["status"]).toBe("400");
                expect(Array.isArray(body["details"])).toBe(true);
            });
            test("Return a 400 HttpError response listing the issues when search parameters fail schema validation", async () => {
                router.endpoint({
                    url: "/search-fail",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({
                            page: req.searchParams(
                                z.object({ page: z.string() }),
                            ),
                        }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/search-fail"),
                );

                expect(response.status).toBe(400);
                const body = (await response.json()) as Record<string, unknown>;
                expect(body["status"]).toBe("400");
                expect(Array.isArray(body["details"])).toBe(true);
            });
            test("Expose form fields through req.fields() including repeated field names as arrays", async () => {
                router.endpoint({
                    url: "/fields",
                    method: ["POST"],
                    handler: async ({ req }) =>
                        HttpRes.json({ fields: await req.fields() }),
                });

                const formData = new FormData();
                formData.append("tag", "a");
                formData.append("tag", "b");
                formData.set("title", "hello");
                const response = await router.fetch(
                    new Request("https://example.com/fields", {
                        method: "POST",
                        body: formData,
                    }),
                );

                expect((await response.json()) as { fields: unknown }).toEqual({
                    fields: { tag: ["a", "b"], title: "hello" },
                });
            });
            test("Return a 400 HttpError response listing the issues when form fields fail schema validation", async () => {
                router.endpoint({
                    url: "/fields-fail",
                    method: ["POST"],
                    handler: async ({ req }) =>
                        HttpRes.json({
                            fields: await req.fields(
                                z.object({ title: z.string() }),
                            ),
                        }),
                });

                const formData = new FormData();
                formData.set("other", "value");
                const response = await router.fetch(
                    new Request("https://example.com/fields-fail", {
                        method: "POST",
                        body: formData,
                    }),
                );

                expect(response.status).toBe(400);
                const body = (await response.json()) as Record<string, unknown>;
                expect(body["status"]).toBe("400");
                expect(Array.isArray(body["details"])).toBe(true);
            });
            test("Expose uploaded files through req.files() as file collections keyed by the file field name", async () => {
                router.endpoint({
                    url: "/upload",
                    method: ["POST"],
                    handler: async ({ req }) => {
                        const files = await req.files();
                        const collection = files.get("doc");
                        if (collection === null) {
                            return HttpRes.json({ missing: true });
                        }
                        return HttpRes.json({
                            size: collection.size(),
                            name: collection.first()?.name ?? null,
                            text: await collection.first()?.asText(),
                            contentType:
                                collection.first()?.contentType ?? null,
                        });
                    },
                });

                const responseFormData = new FormData();
                responseFormData.set(
                    "doc",
                    new File(["hello"], "doc.txt", { type: "text/plain" }),
                );

                const response = await router.fetch(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        body: responseFormData,
                    }),
                );

                expect(response.status).toBe(200);
                expect(
                    (await response.json()) as Record<string, unknown>,
                ).toEqual({
                    size: 1,
                    name: "doc.txt",
                    text: "hello",
                    contentType: "text/plain",
                });
            });
            test("Expose only the file fields declared in the schema passed to req.files()", async () => {
                router.endpoint({
                    url: "/declared-files",
                    method: ["POST"],
                    handler: async ({ req }) => {
                        const files = await req.files({
                            doc: { contentType: "text/plain" },
                        });
                        return HttpRes.json({
                            fields: [...files].map(([field]) => field),
                        });
                    },
                });

                const declaredFormData = new FormData();
                declaredFormData.set(
                    "doc",
                    new File(["hello"], "doc.txt", { type: "text/plain" }),
                );

                const declaredResponse = await router.fetch(
                    new Request("https://example.com/declared-files", {
                        method: "POST",
                        body: declaredFormData,
                    }),
                );
                const undeclaredFormData = new FormData();
                undeclaredFormData.set(
                    "doc",
                    new File(["hello"], "doc.txt", { type: "text/plain" }),
                );
                undeclaredFormData.set(
                    "extra",
                    new File(["hello"], "extra.txt", { type: "text/plain" }),
                );

                const undeclaredResponse = await router.fetch(
                    new Request("https://example.com/declared-files", {
                        method: "POST",
                        body: undeclaredFormData,
                    }),
                );

                expect(
                    (await declaredResponse.json()) as { fields: string[] },
                ).toEqual({
                    fields: ["doc"],
                });
                expect(undeclaredResponse.status).toBe(400);
                expect(
                    (await undeclaredResponse.json()) as Record<
                        string,
                        unknown
                    >,
                ).toMatchObject({
                    details: { extra: 'File field "extra" is not declared.' },
                });
            });
            test("Return a 400 HttpError response when an uploaded file exceeds the maximum size declared in the file definition", async () => {
                router.endpoint({
                    url: "/max-size",
                    method: ["POST"],
                    handler: async ({ req }) => {
                        const files = await req.files({
                            doc: { maxFileSize: FileSize.fromBytes(2) },
                        });
                        return HttpRes.json({
                            fields: [...files].map(([field]) => field),
                        });
                    },
                });

                const responseFormData = new FormData();
                responseFormData.set(
                    "doc",
                    new File(["hello"], "doc.txt", { type: "text/plain" }),
                );

                const response = await router.fetch(
                    new Request("https://example.com/max-size", {
                        method: "POST",
                        body: responseFormData,
                    }),
                );

                expect(response.status).toBe(400);
                const body = (await response.json()) as Record<string, unknown>;
                expect(body["status"]).toBe("400");
            });
            test("Return a 400 HttpError response when an uploaded file content type does not match the declared content type", async () => {
                router.endpoint({
                    url: "/max-type",
                    method: ["POST"],
                    handler: async ({ req }) => {
                        const files = await req.files({
                            doc: { contentType: "application/pdf" },
                        });
                        return HttpRes.json({
                            fields: [...files].map(([field]) => field),
                        });
                    },
                });

                const responseFormData = new FormData();
                responseFormData.set(
                    "doc",
                    new File(["hello"], "doc.txt", { type: "text/plain" }),
                );

                const response = await router.fetch(
                    new Request("https://example.com/max-type", {
                        method: "POST",
                        body: responseFormData,
                    }),
                );

                expect(response.status).toBe(400);
                const body = (await response.json()) as Record<string, unknown>;
                expect(body["status"]).toBe("400");
            });
            test("Return a 400 HttpError response when an uploaded file name does not match the declared name pattern", async () => {
                router.endpoint({
                    url: "/name-pattern",
                    method: ["POST"],
                    handler: async ({ req }) => {
                        const files = await req.files({
                            doc: { name: /^report-.*\.pdf$/u },
                        });
                        return HttpRes.json({
                            fields: [...files].map(([field]) => field),
                        });
                    },
                });

                const responseFormData = new FormData();
                responseFormData.set(
                    "doc",
                    new File(["hello"], "doc.txt", { type: "text/plain" }),
                );

                const response = await router.fetch(
                    new Request("https://example.com/name-pattern", {
                        method: "POST",
                        body: responseFormData,
                    }),
                );

                expect(response.status).toBe(400);
                const body = (await response.json()) as Record<string, unknown>;
                expect(body["status"]).toBe("400");
            });
            test("Return a 400 HttpError response when more files are uploaded than the declared maximum", async () => {
                router.endpoint({
                    url: "/max-files",
                    method: ["POST"],
                    handler: async ({ req }) => {
                        const files = await req.files({ doc: { max: 1 } });
                        return HttpRes.json({
                            fields: [...files].map(([field]) => field),
                        });
                    },
                });

                const formData = new FormData();
                formData.append(
                    "doc",
                    new File(["hello"], "one.txt", { type: "text/plain" }),
                );
                formData.append(
                    "doc",
                    new File(["hello"], "two.txt", { type: "text/plain" }),
                );
                const response = await router.fetch(
                    new Request("https://example.com/max-files", {
                        method: "POST",
                        body: formData,
                    }),
                );

                expect(response.status).toBe(400);
                const body = (await response.json()) as Record<string, unknown>;
                expect(body["status"]).toBe("400");
            });
            test("Return a 400 HttpError response when fewer files are uploaded than the declared minimum", async () => {
                router.endpoint({
                    url: "/min-files",
                    method: ["POST"],
                    handler: async ({ req }) => {
                        const files = await req.files({ doc: { min: 2 } });
                        return HttpRes.json({
                            fields: [...files].map(([field]) => field),
                        });
                    },
                });

                const responseFormData = new FormData();
                responseFormData.set(
                    "doc",
                    new File(["hello"], "doc.txt", { type: "text/plain" }),
                );

                const response = await router.fetch(
                    new Request("https://example.com/min-files", {
                        method: "POST",
                        body: responseFormData,
                    }),
                );

                expect(response.status).toBe(400);
                const body = (await response.json()) as Record<string, unknown>;
                expect(body["status"]).toBe("400");
            });
            test("Return a 400 HttpError response when a required file is missing and accept the request when the field is optional", async () => {
                const required = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                required.endpoint({
                    url: "/required-file",
                    method: ["POST"],
                    handler: async ({ req }) => {
                        const files = await req.files({ doc: {} });
                        return HttpRes.json({
                            fields: [...files].map(([field]) => field),
                        });
                    },
                });
                router.endpoint({
                    url: "/optional-file",
                    method: ["POST"],
                    handler: async ({ req }) => {
                        const files = await req.files({
                            doc: { optional: true },
                        });
                        return HttpRes.json({
                            fields: [...files].map(([field]) => field),
                        });
                    },
                });

                const empty = new FormData();
                empty.set("other", "value");
                const requiredResponse = await required.fetch(
                    new Request("https://example.com/required-file", {
                        method: "POST",
                        body: empty,
                    }),
                );
                const optionalResponse = await router.fetch(
                    new Request("https://example.com/optional-file", {
                        method: "POST",
                        body: empty,
                    }),
                );

                expect(requiredResponse.status).toBe(400);
                expect(
                    (await requiredResponse.json()) as Record<string, unknown>,
                ).toMatchObject({ status: "400" });
                expect(optionalResponse.status).toBe(200);
            });
            test("Support a dynamic file definition that inspects the uploaded collection and returns an error message or null", async () => {
                router.endpoint({
                    url: "/dynamic-file",
                    method: ["POST"],
                    handler: async ({ req }) => {
                        const files = await req.files({
                            doc: (collection) => {
                                if (collection === null) {
                                    return null;
                                }
                                if (collection.size() > 1) {
                                    return "Only one file is allowed";
                                }
                                return null;
                            },
                        });
                        return HttpRes.json({
                            fields: [...files].map(([field]) => field),
                        });
                    },
                });

                const singleFormData = new FormData();
                singleFormData.set(
                    "doc",
                    new File(["hello"], "doc.txt", { type: "text/plain" }),
                );

                const single = await router.fetch(
                    new Request("https://example.com/dynamic-file", {
                        method: "POST",
                        body: singleFormData,
                    }),
                );
                const formData = new FormData();
                formData.append(
                    "doc",
                    new File(["hello"], "one.txt", { type: "text/plain" }),
                );
                formData.append(
                    "doc",
                    new File(["hello"], "two.txt", { type: "text/plain" }),
                );
                const multiple = await router.fetch(
                    new Request("https://example.com/dynamic-file", {
                        method: "POST",
                        body: formData,
                    }),
                );

                expect(single.status).toBe(200);
                expect(multiple.status).toBe(400);
                const body = (await multiple.json()) as Record<string, unknown>;
                expect(body["details"]).toEqual({
                    doc: "Only one file is allowed",
                });
            });
            test("Read the request body as text, bytes, ArrayBuffer, and Blob through the corresponding req readers", async () => {
                const asText = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                asText.endpoint({
                    url: "/read-text",
                    method: ["POST"],
                    handler: async ({ req }) =>
                        HttpRes.json({ value: await req.text() }),
                });
                const asBytes = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                asBytes.endpoint({
                    url: "/read-bytes",
                    method: ["POST"],
                    handler: async ({ req }) =>
                        HttpRes.json({ value: [...(await req.bytes())] }),
                });
                const asArrayBuffer = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                asArrayBuffer.endpoint({
                    url: "/read-array-buffer",
                    method: ["POST"],
                    handler: async ({ req }) =>
                        HttpRes.json({
                            value: new TextDecoder().decode(
                                await req.arrayBuffer(),
                            ),
                        }),
                });
                router.endpoint({
                    url: "/read-blob",
                    method: ["POST"],
                    handler: async ({ req }) =>
                        HttpRes.json({
                            value: await (await req.blob()).text(),
                        }),
                });

                const body = { method: "POST", body: "abc" };
                expect(
                    (await (
                        await asText.fetch(
                            new Request("https://example.com/read-text", body),
                        )
                    ).json()) as { value: string },
                ).toEqual({ value: "abc" });
                expect(
                    (await (
                        await asBytes.fetch(
                            new Request("https://example.com/read-bytes", body),
                        )
                    ).json()) as { value: number[] },
                ).toEqual({ value: [97, 98, 99] });
                expect(
                    (await (
                        await asArrayBuffer.fetch(
                            new Request(
                                "https://example.com/read-array-buffer",
                                body,
                            ),
                        )
                    ).json()) as { value: string },
                ).toEqual({ value: "abc" });
                expect(
                    (await (
                        await router.fetch(
                            new Request("https://example.com/read-blob", body),
                        )
                    ).json()) as { value: string },
                ).toEqual({ value: "abc" });
            });
            test("Expose a streamed request body through req.readableStream", async () => {
                router.endpoint({
                    url: "/stream-request",
                    method: ["POST"],
                    handler: async ({ req }) => {
                        const stream = req.readableStream;
                        if (stream === null) {
                            return HttpRes.json({ total: 0 });
                        }
                        let total = 0;
                        for await (const chunk of stream) {
                            total += (chunk as Uint8Array).length;
                        }
                        return HttpRes.json({ total });
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/stream-request", {
                        method: "POST",
                        body: "abcd",
                    }),
                );

                expect((await response.json()) as { total: number }).toEqual({
                    total: 4,
                });
            });
            test("Iterate the request body chunks through the async iterator exposed on req", async () => {
                router.endpoint({
                    url: "/iterate-request",
                    method: ["POST"],
                    handler: async ({ req }) => {
                        let total = 0;
                        for await (const chunk of req) {
                            total += (chunk as Uint8Array).length;
                        }
                        return HttpRes.json({ total });
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/iterate-request", {
                        method: "POST",
                        body: "abcd",
                    }),
                );

                expect((await response.json()) as { total: number }).toEqual({
                    total: 4,
                });
            });
            test("Expose the underlying Web API Request through req.webReq", async () => {
                router.endpoint({
                    url: "/web-request",
                    method: ["POST"],
                    handler: ({ req }) =>
                        HttpRes.json({
                            isRequest: req.webReq instanceof Request,
                            method: req.webReq.method,
                            url: req.webReq.url,
                        }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/web-request", {
                        method: "POST",
                        body: "x",
                    }),
                );

                expect(
                    (await response.json()) as Record<string, unknown>,
                ).toEqual({
                    isRequest: true,
                    method: "POST",
                    url: "https://example.com/web-request",
                });
            });
            test("Expose the AbortSignal of the underlying request through req.signal", async () => {
                router.endpoint({
                    url: "/signal",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({
                            isSignal: req.signal instanceof AbortSignal,
                            aborted: req.signal.aborted,
                        }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/signal"),
                );

                expect(
                    (await response.json()) as Record<string, unknown>,
                ).toEqual({
                    isSignal: true,
                    aborted: false,
                });
            });
            test("Read the size, indexed file, first file, and emptiness from a file collection and iterate it", async () => {
                router.endpoint({
                    url: "/collection",
                    method: ["POST"],
                    handler: async ({ req }) => {
                        const collection = (await req.files()).get("doc");
                        if (collection === null) {
                            return HttpRes.json({ missing: true });
                        }
                        return HttpRes.json({
                            size: collection.size(),
                            isEmpty: collection.isEmpty(),
                            indexed: collection.get(0)?.name ?? null,
                            outOfBounds: collection.get(9),
                            first: collection.first()?.name ?? null,
                            iterated: [...collection].map((file) => file.name),
                        });
                    },
                });

                const responseFormData = new FormData();
                responseFormData.set(
                    "doc",
                    new File(["hello"], "doc.txt", { type: "text/plain" }),
                );

                const response = await router.fetch(
                    new Request("https://example.com/collection", {
                        method: "POST",
                        body: responseFormData,
                    }),
                );

                expect(
                    (await response.json()) as Record<string, unknown>,
                ).toEqual({
                    size: 1,
                    isEmpty: false,
                    indexed: "doc.txt",
                    outOfBounds: null,
                    first: "doc.txt",
                    iterated: ["doc.txt"],
                });
            });
            test("Throw a 400 HttpError from getOrFail when the requested file index does not exist and return the first file from firstOrFail", async () => {
                const getOrFail = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                getOrFail.endpoint({
                    url: "/get-or-fail",
                    method: ["POST"],
                    handler: async ({ req }) => {
                        const collection = (await req.files()).get("doc");
                        if (collection === null) {
                            return HttpRes.json({ missing: true });
                        }
                        return HttpRes.json({
                            name: collection.getOrFail(9).name,
                        });
                    },
                });
                router.endpoint({
                    url: "/first-or-fail",
                    method: ["POST"],
                    handler: async ({ req }) => {
                        const files = await req.files();
                        const collection = files.get("doc");
                        if (collection === null) {
                            return HttpRes.json({ missing: true });
                        }
                        return HttpRes.json({
                            name: collection.firstOrFail().name,
                        });
                    },
                });

                const getFormData = new FormData();
                getFormData.set(
                    "doc",
                    new File(["hello"], "doc.txt", { type: "text/plain" }),
                );

                const getResponse = await getOrFail.fetch(
                    new Request("https://example.com/get-or-fail", {
                        method: "POST",
                        body: getFormData,
                    }),
                );
                const firstFormData = new FormData();
                firstFormData.set(
                    "doc",
                    new File(["hello"], "doc.txt", { type: "text/plain" }),
                );

                const firstResponse = await router.fetch(
                    new Request("https://example.com/first-or-fail", {
                        method: "POST",
                        body: firstFormData,
                    }),
                );

                expect(getResponse.status).toBe(400);
                expect(
                    (await getResponse.json()) as Record<string, unknown>,
                ).toMatchObject({ status: "400" });
                expect(firstResponse.status).toBe(200);
                expect(
                    (await firstResponse.json()) as { name: string },
                ).toEqual({
                    name: "doc.txt",
                });
            });
            test("Read the uploaded file content as text, bytes, ArrayBuffer, and a readable stream and expose its name, content type, size, and last modified date", async () => {
                router.endpoint({
                    url: "/file-access",
                    method: ["POST"],
                    handler: async ({ req }) => {
                        const files = await req.files();
                        const file = files.get("doc")?.first() ?? null;
                        if (file === null) {
                            return HttpRes.json({});
                        }
                        let streamed = 0;
                        for await (const chunk of file.asReadableStream()) {
                            streamed += chunk.length;
                        }
                        return HttpRes.json({
                            text: await file.asText(),
                            bytes: [...(await file.asBytes())],
                            arrayBuffer: new TextDecoder().decode(
                                await file.asArrayBuffer(),
                            ),
                            streamed,
                            name: file.name,
                            contentType: file.contentType,
                            fileSize: file.fileSize.toBytes(),
                            lastModified: file.lastModified instanceof Date,
                            asFile: file.asFile() instanceof File,
                        });
                    },
                });

                const responseFormData = new FormData();
                responseFormData.set(
                    "doc",
                    new File(["hello"], "doc.txt", { type: "text/plain" }),
                );

                const response = await router.fetch(
                    new Request("https://example.com/file-access", {
                        method: "POST",
                        body: responseFormData,
                    }),
                );

                expect(
                    (await response.json()) as Record<string, unknown>,
                ).toEqual({
                    text: "hello",
                    bytes: [104, 101, 108, 108, 111],
                    arrayBuffer: "hello",
                    streamed: 5,
                    name: "doc.txt",
                    contentType: "text/plain",
                    fileSize: 5,
                    lastModified: true,
                    asFile: true,
                });
            });
            test("Set the response status, status text, body, and arbitrary headers through the response builder and observe them on the returned Response", async () => {
                router.endpoint({
                    url: "/builder",
                    method: ["GET"],
                    handler: () =>
                        HttpRes.create()
                            .setStatus(201)
                            .setStatusText("Created")
                            .setHeader("X-Custom", "value")
                            .setBody("created"),
                });

                const response = await router.fetch(
                    new Request("https://example.com/builder"),
                );

                expect(response.status).toBe(201);
                expect(response.statusText).toBe("Created");
                expect(response.headers.get("x-custom")).toBe("value");
                expect(await response.text()).toBe("created");
            });
            test("Stream a response body provided as an async iterable through the returned Response", async () => {
                router.endpoint({
                    url: "/stream-response",
                    method: ["GET"],
                    handler: () =>
                        HttpRes.create().setBody(
                            (async function* generate() {
                                await Promise.resolve();
                                yield encode("chunk-one");
                                yield encode("chunk-two");
                            })(),
                        ),
                });

                const response = await router.fetch(
                    new Request("https://example.com/stream-response"),
                );

                expect(response.status).toBe(200);
                expect(await response.text()).toBe("chunk-onechunk-two");
            });
            test("Set the Content-Type, Content-Length, Content-Encoding, Content-Language, Content-Disposition, Content-Range, Cache-Control, ETag, and Location headers through their dedicated setters", async () => {
                router.endpoint({
                    url: "/headers-builder",
                    method: ["GET"],
                    handler: () =>
                        HttpRes.create()
                            .setContentType("text/plain")
                            .setContentLength(4)
                            .setContentEncoding("gzip")
                            .setContentLanguage("en")
                            .setContentDisposition("inline")
                            .setContentRange("bytes 0-3/4")
                            .setCacheControl("no-store")
                            .setETag('"abc"')
                            .setLocation("/elsewhere")
                            .setBody("body"),
                });

                const response = await router.fetch(
                    new Request("https://example.com/headers-builder"),
                );

                expect(response.headers.get("content-type")).toBe("text/plain");
                expect(response.headers.get("content-length")).toBe("4");
                expect(response.headers.get("content-encoding")).toBe("gzip");
                expect(response.headers.get("content-language")).toBe("en");
                expect(response.headers.get("content-disposition")).toBe(
                    "inline",
                );
                expect(response.headers.get("content-range")).toBe(
                    "bytes 0-3/4",
                );
                expect(response.headers.get("cache-control")).toBe("no-store");
                expect(response.headers.get("etag")).toBe('"abc"');
                expect(response.headers.get("location")).toBe("/elsewhere");
            });
            test("Append a value to an existing response header so both values are present on the returned Response", async () => {
                router.endpoint({
                    url: "/append-header",
                    method: ["GET"],
                    handler: () =>
                        HttpRes.create()
                            .setHeader("X-Multi", "first")
                            .appendHeader("X-Multi", "second")
                            .setBody("body"),
                });

                const response = await router.fetch(
                    new Request("https://example.com/append-header"),
                );

                const value = response.headers.get("x-multi") ?? "";
                expect(value).toContain("first");
                expect(value).toContain("second");
            });
            test("Read back a previously set header through getHeader and receive null for a header that was never set", async () => {
                router.endpoint({
                    url: "/get-header",
                    method: ["GET"],
                    handler: () => {
                        const res = HttpRes.create();
                        res.setHeader("X-Set", "value");
                        return HttpRes.json({
                            set: res.getHeader("X-Set"),
                            unset: res.getHeader("X-Unset"),
                        });
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/get-header"),
                );

                expect(
                    (await response.json()) as Record<string, unknown>,
                ).toEqual({
                    set: "value",
                    unset: null,
                });
            });
            test("Return a text/plain Response containing the given body from the text response helper", async () => {
                router.endpoint({
                    url: "/text-helper",
                    method: ["GET"],
                    handler: () => HttpRes.text("plain text"),
                });

                const response = await router.fetch(
                    new Request("https://example.com/text-helper"),
                );

                expect(response.status).toBe(200);
                expect(response.headers.get("content-type")).toBe("text/plain");
                expect(await response.text()).toBe("plain text");
            });
            test("Return a text/html Response containing the given body from the html response helper", async () => {
                router.endpoint({
                    url: "/html-helper",
                    method: ["GET"],
                    handler: () => HttpRes.html("<h1>Hello</h1>"),
                });

                const response = await router.fetch(
                    new Request("https://example.com/html-helper"),
                );

                expect(response.status).toBe(200);
                expect(response.headers.get("content-type")).toBe("text/html");
                expect(await response.text()).toBe("<h1>Hello</h1>");
            });
            test("Return an application/json Response containing the serialized value from the json response helper", async () => {
                router.endpoint({
                    url: "/json-helper",
                    method: ["GET"],
                    handler: () => HttpRes.json({ nested: { value: 1 } }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/json-helper"),
                );

                expect(response.status).toBe(200);
                expect(response.headers.get("content-type")).toBe(
                    "application/json",
                );
                expect(await response.json()).toEqual({
                    nested: { value: 1 },
                });
            });
            test("Validate the value passed to the json response helper against the provided schema before serializing it", async () => {
                router.endpoint({
                    url: "/json-output-schema",
                    method: ["GET"],
                    handler: () =>
                        HttpRes.json(
                            { name: "  spaced  " },
                            z.object({ name: z.string().trim() }),
                        ),
                });

                const response = await router.fetch(
                    new Request("https://example.com/json-output-schema"),
                );

                expect(response.status).toBe(200);
                expect(await response.json()).toEqual({
                    name: "spaced",
                });
            });
            test("Surface an error response when the json response helper is given content that fails its output schema", async () => {
                router.endpoint({
                    url: "/json-output-schema-fail",
                    method: ["GET"],
                    handler: () =>
                        HttpRes.json(
                            { count: 1 },
                            z.object({ count: z.number().min(5) }),
                        ),
                });

                const response = await router.fetch(
                    new Request("https://example.com/json-output-schema-fail"),
                );

                expect(response.status).toBe(400);
            });
            test("Return a 404 Response with body 'Not found' and Content-Type text/html from the notFound response helper", async () => {
                router.endpoint({
                    url: "/not-found-helper",
                    method: ["GET"],
                    handler: () => HttpRes.notFound(),
                });

                const response = await router.fetch(
                    new Request("https://example.com/not-found-helper"),
                );

                expect(response.status).toBe(404);
                expect(response.headers.get("content-type")).toBe("text/html");
                expect(await response.text()).toBe("Not found");
            });
            test("Return a 302 Response with the Location header from the redirect response helper", async () => {
                router.endpoint({
                    url: "/redirect-helper",
                    method: ["GET"],
                    handler: () => HttpRes.redirect("/target"),
                });

                const response = await router.fetch(
                    new Request("https://example.com/redirect-helper"),
                );

                expect(response.status).toBe(302);
                expect(response.headers.get("location")).toBe("/target");
            });
            test("Return a 301 Response with the Location header from the permanentRedirect response helper", async () => {
                router.endpoint({
                    url: "/permanent-redirect-helper",
                    method: ["GET"],
                    handler: () => HttpRes.permanentRedirect("/target"),
                });

                const response = await router.fetch(
                    new Request(
                        "https://example.com/permanent-redirect-helper",
                    ),
                );

                expect(response.status).toBe(301);
                expect(response.headers.get("location")).toBe("/target");
            });
            test("Wrap an existing Web API Response with fromWebRes and preserve its status, headers, and body", async () => {
                router.endpoint({
                    url: "/from-web-res",
                    method: ["GET"],
                    handler: () =>
                        HttpRes.fromWebRes(
                            new Response("wrapped", {
                                status: 418,
                                headers: { "X-Original": "yes" },
                            }),
                        ),
                });

                const response = await router.fetch(
                    new Request("https://example.com/from-web-res"),
                );

                expect(response.status).toBe(418);
                expect(response.headers.get("x-original")).toBe("yes");
                expect(await response.text()).toBe("wrapped");
            });
            test("Set a cookie through putCookie and observe the configured attributes on the emitted Set-Cookie header", async () => {
                router.endpoint({
                    url: "/set-cookie",
                    method: ["GET"],
                    handler: () => {
                        const res = HttpRes.create();
                        res.putCookie("session", "abc", {
                            httpOnly: true,
                            secure: true,
                            sameSite: "Strict",
                            maxAge: 3600,
                            domain: "example.com",
                            path: "/",
                            priority: "High",
                        });
                        return res.setBody("done");
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/set-cookie"),
                );
                const header = response.headers.get("set-cookie") ?? "";

                expect(header).toContain("session=abc");
                expect(header).toContain("Max-Age=3600");
                expect(header).toContain("Domain=example.com");
                expect(header).toContain("Path=/");
                expect(header).toContain("Secure");
                expect(header).toContain("HttpOnly");
                expect(header).toContain("SameSite=Strict");
                expect(header).toContain("Priority=High");
            });
            test("Update an existing cookie through putCookie without emitting duplicate Set-Cookie entries for the same cookie name", async () => {
                router.endpoint({
                    url: "/update-cookie",
                    method: ["GET"],
                    handler: () => {
                        const res = HttpRes.create();
                        res.putCookie("session", "first");
                        res.putCookie("session", "second");
                        return res.setBody("done");
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/update-cookie"),
                );

                expect(response.headers.get("set-cookie")).toBe(
                    "session=second; SameSite=Lax",
                );
            });
            test("Expire a cookie through removeCookie and observe a Set-Cookie header with Max-Age=0 and an expiry in the past", async () => {
                router.endpoint({
                    url: "/remove-cookie",
                    method: ["GET"],
                    handler: () => {
                        const res = HttpRes.create();
                        res.putCookie("session", "abc");
                        res.removeCookie("session");
                        return res.setBody("done");
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/remove-cookie"),
                );
                const header = response.headers.get("set-cookie") ?? "";

                expect(header).toContain("session=");
                expect(header).toContain("Max-Age=0");
                expect(header).toContain("Expires=");
            });
            test("Strip every Set-Cookie header with withoutCookies() and only the named cookie with withoutCookies(name)", async () => {
                const named = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                named.endpoint({
                    url: "/strip-named",
                    method: ["GET"],
                    handler: () => {
                        const res = HttpRes.create();
                        res.putCookie("keep", "1");
                        res.putCookie("drop", "2");
                        res.withoutCookies("drop");
                        return res.setBody("done");
                    },
                });
                router.endpoint({
                    url: "/strip-all",
                    method: ["GET"],
                    handler: () => {
                        const res = HttpRes.create();
                        res.putCookie("keep", "1");
                        res.withoutCookies();
                        return res.setBody("done");
                    },
                });

                const namedResponse = await named.fetch(
                    new Request("https://example.com/strip-named"),
                );
                const allResponse = await router.fetch(
                    new Request("https://example.com/strip-all"),
                );

                expect(namedResponse.headers.get("set-cookie")).toBe(
                    "keep=1; SameSite=Lax",
                );
                expect(allResponse.headers.get("set-cookie")).toBeNull();
            });
            test("Report cookie presence through hasCookies() for any cookie and through hasCookies(name) for a specific cookie", async () => {
                router.endpoint({
                    url: "/has-cookies",
                    method: ["GET"],
                    handler: () => {
                        const res = HttpRes.create();
                        const before = res.hasCookies();
                        res.putCookie("present", "1");
                        return HttpRes.json({
                            before,
                            any: res.hasCookies(),
                            present: res.hasCookies("present"),
                            missing: res.hasCookies("missing"),
                        });
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/has-cookies"),
                );

                expect(
                    (await response.json()) as Record<string, unknown>,
                ).toEqual({
                    before: false,
                    any: true,
                    present: true,
                    missing: false,
                });
            });
            test("Apply the secure and host cookie name prefixes together with the partitioned, priority, sameSite, secure, httpOnly, domain, path, expires, and maxAge settings to the emitted Set-Cookie header", async () => {
                router.endpoint({
                    url: "/cookie-settings",
                    method: ["GET"],
                    handler: () => {
                        const res = HttpRes.create();
                        res.putCookie("secure-cookie", "1", {
                            prefix: "secure",
                            secure: true,
                        });
                        res.putCookie("host-cookie", "2", {
                            prefix: "host",
                            secure: true,
                            path: "/",
                        });
                        res.putCookie("partitioned-cookie", "3", {
                            partitioned: true,
                            sameSite: "None",
                            priority: "Low",
                        });
                        return res.setBody("done");
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/cookie-settings"),
                );
                const header = response.headers.get("set-cookie") ?? "";

                expect(header).toContain("__Secure-secure-cookie=1; Secure");
                expect(header).toContain(
                    "__Host-host-cookie=2; Path=/; Secure",
                );
                expect(header).toContain(
                    "partitioned-cookie=3; SameSite=None; Priority=Low; Partitioned",
                );
            });
            test("Run endpoint-specific middleware registered through the endpoint middlewares builder before the endpoint handler", async () => {
                const order: string[] = [];
                router.endpoint({
                    url: "/endpoint-middleware",
                    method: ["GET"],
                    handler: () => {
                        order.push("handler");
                        return HttpRes.text("done");
                    },
                    middlewares: (builder) =>
                        builder.use(async ({ next }) => {
                            order.push("middleware");
                            return await next();
                        }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/endpoint-middleware"),
                );

                expect(response.status).toBe(200);
                expect(order).toEqual(["middleware", "handler"]);
            });
            test("Run shared middleware registered with use before endpoint-specific middleware", async () => {
                const order: string[] = [];
                router.use(async ({ next }) => {
                    order.push("shared");
                    return await next();
                });
                router.endpoint({
                    url: "/ordering",
                    method: ["GET"],
                    handler: () => {
                        order.push("handler");
                        return HttpRes.text("done");
                    },
                    middlewares: (builder) =>
                        builder.use(async ({ next }) => {
                            order.push("endpoint-specific");
                            return await next();
                        }),
                });

                await (
                    await router.fetch(
                        new Request("https://example.com/ordering"),
                    )
                ).text();

                expect(order).toEqual([
                    "shared",
                    "endpoint-specific",
                    "handler",
                ]);
            });
            test("Run endpoint-specific middleware in the order it was registered through the builder", async () => {
                const order: string[] = [];
                router.endpoint({
                    url: "/middleware-order",
                    method: ["GET"],
                    handler: () => {
                        order.push("handler");
                        return HttpRes.json({ order });
                    },
                    middlewares: (builder) =>
                        builder
                            .use(async ({ next }) => {
                                order.push("first");
                                return await next();
                            })
                            .use(async ({ next }) => {
                                order.push("second");
                                return await next();
                            }),
                });

                await (
                    await router.fetch(
                        new Request("https://example.com/middleware-order"),
                    )
                ).text();

                expect(order).toEqual(["first", "second", "handler"]);
            });
            test("Short-circuit endpoint processing when endpoint middleware returns an error response without calling next", async () => {
                const order: string[] = [];
                router.endpoint({
                    url: "/middleware-stop",
                    method: ["GET"],
                    handler: () => {
                        order.push("handler");
                        return HttpRes.text("handler");
                    },
                    middlewares: (builder) =>
                        builder.use(() => {
                            order.push("middleware");
                            return HttpRes.create()
                                .setStatus(403)
                                .setBody("forbidden");
                        }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/middleware-stop"),
                );

                expect(response.status).toBe(403);
                expect(await response.text()).toBe("forbidden");
                expect(order).toEqual(["middleware"]);
            });
            test("Allow endpoint middleware to modify the response returned by next before it is returned to the caller", async () => {
                router.endpoint({
                    url: "/middleware-modify",
                    method: ["GET"],
                    handler: () => HttpRes.text("modified"),
                    middlewares: (builder) =>
                        builder.use(async ({ next }) => {
                            const response = await next();
                            response.setHeader("X-Modified", "yes");
                            return response;
                        }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/middleware-modify"),
                );

                expect(response.headers.get("x-modified")).toBe("yes");
                expect(await response.text()).toBe("modified");
            });
            test("Share the request context between endpoint middleware and the endpoint handler of one request", async () => {
                router.endpoint({
                    url: "/shared-state",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ user: req.context.get(USER) }),
                    middlewares: (builder) =>
                        builder.use(async ({ req, next }) => {
                            req.context.put(USER, "endpoint-user");
                            const response = await next();
                            return response.setHeader(
                                "X-From-Middleware",
                                "yes",
                            );
                        }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/shared-state"),
                );

                expect(response.headers.get("x-from-middleware")).toBe("yes");
                expect(
                    (await response.json()) as Record<string, unknown>,
                ).toEqual({
                    user: "endpoint-user",
                });
            });
            test("Accept an invocable middleware object through the endpoint middlewares builder", async () => {
                const order: string[] = [];
                router.endpoint({
                    url: "/object-middleware",
                    method: ["GET"],
                    handler: () => {
                        order.push("handler");
                        return HttpRes.text("done");
                    },
                    middlewares: (builder) =>
                        builder.use({
                            invoke: async ({ next }) => {
                                order.push("object-middleware");
                                return await next();
                            },
                        }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/object-middleware"),
                );

                expect(response.status).toBe(200);
                expect(order).toEqual(["object-middleware", "handler"]);
            });
            test("Await asynchronous endpoint middleware before invoking the endpoint handler", async () => {
                const order: string[] = [];
                router.endpoint({
                    url: "/async-middleware",
                    method: ["GET"],
                    handler: () => {
                        order.push("handler");
                        return HttpRes.text("done");
                    },
                    middlewares: (builder) =>
                        builder.use(async ({ next }) => {
                            await new Promise((resolve) =>
                                setTimeout(resolve, 5),
                            );
                            order.push("middleware-finished");
                            return await next();
                        }),
                });

                await (
                    await router.fetch(
                        new Request("https://example.com/async-middleware"),
                    )
                ).text();

                expect(order).toEqual(["middleware-finished", "handler"]);
            });
            test("Expose a request-scoped context to middleware and handlers that persists values along the middleware chain and into the handler", async () => {
                router.use(async ({ req, next }) => {
                    req.context.put(REQUEST_ID, "req-1");
                    return await next();
                });
                router.endpoint({
                    url: "/context",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({
                            requestId: req.context.get(REQUEST_ID),
                        }),
                });

                const response = await router.fetch(
                    new Request("https://example.com/context"),
                );

                expect(
                    (await response.json()) as Record<string, unknown>,
                ).toEqual({
                    requestId: "req-1",
                });
            });
            test("Isolate the execution context between sequential requests so values stored during the first request are not visible during the second", async () => {
                router.endpoint({
                    url: "/isolated-context",
                    method: ["GET"],
                    handler: ({ req }) => {
                        const before = req.context.get(REQUEST_ID);
                        req.context.put(REQUEST_ID, "stored");
                        return HttpRes.json({ before });
                    },
                });

                const first = await router.fetch(
                    new Request("https://example.com/isolated-context"),
                );
                const second = await router.fetch(
                    new Request("https://example.com/isolated-context"),
                );

                expect((await first.json()) as { before: unknown }).toEqual({
                    before: null,
                });
                expect((await second.json()) as { before: unknown }).toEqual({
                    before: null,
                });
            });
        });
        describe("method: group", () => {
            test("Prefix endpoints registered inside group(prefix, fn) with the given prefix so requests must include it to match", async () => {
                router.group("/api", () => {
                    router.endpoint({
                        url: "/users",
                        method: ["GET"],
                        handler: () => HttpRes.text("users"),
                    });
                });

                const inside = await router.fetch(
                    new Request("https://example.com/api/users"),
                );
                const outside = await router.fetch(
                    new Request("https://example.com/users"),
                );

                expect(inside.status).toBe(200);
                expect(outside.status).toBe(404);
            });
            test("Register endpoints inside group(fn) without an additional prefix so they keep the router current prefix", async () => {
                router.group(() => {
                    router.endpoint({
                        url: "/nested",
                        method: ["GET"],
                        handler: () => HttpRes.text("nested"),
                    });
                });

                const response = await router.fetch(
                    new Request("https://example.com/nested"),
                );

                expect(response.status).toBe(200);
                expect(await response.text()).toBe("nested");
            });
            test("Combine the prefixes of nested groups so an endpoint registered in a nested group matches the full concatenated path", async () => {
                router.group("/v1", () => {
                    router.group("/users", () => {
                        router.endpoint({
                            url: "/:id",
                            method: ["GET"],
                            handler: ({ req }) =>
                                HttpRes.json({ params: req.params() }),
                        });
                    });
                });

                const response = await router.fetch(
                    new Request("https://example.com/v1/users/3"),
                );

                expect(response.status).toBe(200);
                expect((await response.json()) as { params: unknown }).toEqual({
                    params: { id: "3" },
                });
            });
            test("Inherit the outer prefix when a nested group is registered without its own prefix", async () => {
                router.group("/api", () => {
                    router.group(() => {
                        router.endpoint({
                            url: "/inherited",
                            method: ["GET"],
                            handler: () => HttpRes.text("inherited"),
                        });
                    });
                });

                const response = await router.fetch(
                    new Request("https://example.com/api/inherited"),
                );

                expect(response.status).toBe(200);
                expect(await response.text()).toBe("inherited");
            });
            test("Combine the configured baseUrl with the group prefix for endpoints registered inside a group", async () => {
                const instance = new HttpRouter({
                    baseUrl: "/api",
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                instance.group("/v1", () => {
                    instance.endpoint({
                        url: "/ping",
                        method: ["GET"],
                        handler: () => HttpRes.text("pong"),
                    });
                });

                const full = await instance.fetch(
                    new Request("https://example.com/api/v1/ping"),
                );
                const partial = await instance.fetch(
                    new Request("https://example.com/v1/ping"),
                );

                expect(full.status).toBe(200);
                expect(partial.status).toBe(404);
            });
            test("Return a router base from group so that endpoint, use, and group registrations can be chained", async () => {
                router
                    .group("/one", () => {
                        router.endpoint({
                            url: "/a",
                            method: ["GET"],
                            handler: () => HttpRes.text("a"),
                        });
                    })
                    .endpoint({
                        url: "/two",
                        method: ["GET"],
                        handler: () => HttpRes.text("two"),
                    })
                    .group("/three", () => {
                        router.endpoint({
                            url: "/b",
                            method: ["GET"],
                            handler: () => HttpRes.text("b"),
                        });
                    });

                expect(
                    (
                        await router.fetch(
                            new Request("https://example.com/one/a"),
                        )
                    ).status,
                ).toBe(200);
                expect(
                    (await router.fetch(new Request("https://example.com/two")))
                        .status,
                ).toBe(200);
                expect(
                    (
                        await router.fetch(
                            new Request("https://example.com/three/b"),
                        )
                    ).status,
                ).toBe(200);
            });
            test("Register the same URL in two groups with different prefixes and route each request to the correct handler", async () => {
                router.group("/first", () => {
                    router.endpoint({
                        url: "/shared",
                        method: ["GET"],
                        handler: () => HttpRes.text("first"),
                    });
                });
                router.group("/second", () => {
                    router.endpoint({
                        url: "/shared",
                        method: ["GET"],
                        handler: () => HttpRes.text("second"),
                    });
                });

                expect(
                    await (
                        await router.fetch(
                            new Request("https://example.com/first/shared"),
                        )
                    ).text(),
                ).toBe("first");
                expect(
                    await (
                        await router.fetch(
                            new Request("https://example.com/second/shared"),
                        )
                    ).text(),
                ).toBe("second");
            });
            test("Accept a group defined as an invocable object with an invoke method", async () => {
                router.group({
                    invoke: () => {
                        router.endpoint({
                            url: "/object-group",
                            method: ["GET"],
                            handler: () => HttpRes.text("object-group"),
                        });
                    },
                });

                const response = await router.fetch(
                    new Request("https://example.com/object-group"),
                );

                expect(response.status).toBe(200);
                expect(await response.text()).toBe("object-group");
            });
            test("Extract path parameters for endpoints registered inside a group from the request to the full prefixed path", async () => {
                router.group("/api", () => {
                    router.endpoint({
                        url: "/users/:userId/posts/:postId",
                        method: ["GET"],
                        handler: ({ req }) =>
                            HttpRes.json({ params: req.params() }),
                    });
                });

                const response = await router.fetch(
                    new Request("https://example.com/api/users/1/posts/2"),
                );

                expect((await response.json()) as { params: unknown }).toEqual({
                    params: { userId: "1", postId: "2" },
                });
            });
            test("Normalize a group prefix that contains leading or trailing slashes", async () => {
                router.group("/api/", () => {
                    router.endpoint({
                        url: "/resource",
                        method: ["GET"],
                        handler: () => HttpRes.text("resource"),
                    });
                });

                const response = await router.fetch(
                    new Request("https://example.com/api/resource"),
                );

                expect(response.status).toBe(200);
                expect(await response.text()).toBe("resource");
            });
            test("Run shared middleware registered with use before the group for endpoints registered inside that group", async () => {
                const seen: string[] = [];
                router.use(async ({ next }) => {
                    seen.push("root-middleware");
                    return await next();
                });
                router.group("/api", () => {
                    router.endpoint({
                        url: "/users",
                        method: ["GET"],
                        handler: () => HttpRes.text("users"),
                    });
                });

                await (
                    await router.fetch(
                        new Request("https://example.com/api/users"),
                    )
                ).text();

                expect(seen).toEqual(["root-middleware"]);
            });
            test("Apply shared middleware registered with use inside a group to endpoints registered afterwards in that group and its nested groups", async () => {
                const seen: string[] = [];
                router.group("/api", () => {
                    router.use(async ({ next }) => {
                        seen.push("group-middleware");
                        return await next();
                    });
                    router.endpoint({
                        url: "/first",
                        method: ["GET"],
                        handler: () => HttpRes.text("first"),
                    });
                    router.group("/nested", () => {
                        router.endpoint({
                            url: "/second",
                            method: ["GET"],
                            handler: () => HttpRes.text("second"),
                        });
                    });
                });

                await (
                    await router.fetch(
                        new Request("https://example.com/api/first"),
                    )
                ).text();
                await (
                    await router.fetch(
                        new Request("https://example.com/api/nested/second"),
                    )
                ).text();

                expect(seen).toEqual(["group-middleware", "group-middleware"]);
            });
            test("Should not leak middleware registered inside a group into root routes registered afterwards", async () => {
                const groupMiddleware = vi.fn<HttpMiddlewareFn>(
                    async ({ next }) => {
                        return await next();
                    },
                );
                router.group("/admin", () => {
                    router.use(groupMiddleware);
                    router.endpoint({
                        url: "/panel",
                        method: ["GET"],
                        handler: () => HttpRes.text("panel"),
                    });
                });
                router.endpoint({
                    url: "/public",
                    method: ["GET"],
                    handler: () => HttpRes.text("public"),
                });

                await (
                    await router.fetch(
                        new Request("https://example.com/admin/panel"),
                    )
                ).text();
                expect(groupMiddleware).toHaveBeenCalledTimes(1);

                await (
                    await router.fetch(
                        new Request("https://example.com/public"),
                    )
                ).text();

                expect(groupMiddleware).toHaveBeenCalledTimes(1);
            });
            test("Should not leak middleware registered inside a group into sibling groups registered afterwards", async () => {
                const groupMiddleware = vi.fn<HttpMiddlewareFn>(
                    async ({ next }) => {
                        return await next();
                    },
                );
                router.group("/admin", () => {
                    router.use(groupMiddleware);
                    router.endpoint({
                        url: "/panel",
                        method: ["GET"],
                        handler: () => HttpRes.text("panel"),
                    });
                });
                router.group("/shop", () => {
                    router.endpoint({
                        url: "/cart",
                        method: ["GET"],
                        handler: () => HttpRes.text("cart"),
                    });
                });

                await (
                    await router.fetch(
                        new Request("https://example.com/admin/panel"),
                    )
                ).text();
                expect(groupMiddleware).toHaveBeenCalledTimes(1);

                await (
                    await router.fetch(
                        new Request("https://example.com/shop/cart"),
                    )
                ).text();

                expect(groupMiddleware).toHaveBeenCalledTimes(1);
            });
            test("Should reset the group scope once the callback returns", async () => {
                router.group("/admin", () => {
                    router.endpoint({
                        url: "/panel",
                        method: ["GET"],
                        handler: () => HttpRes.text("panel"),
                    });
                });
                router.endpoint({
                    url: "/public",
                    method: ["GET"],
                    handler: () => HttpRes.text("public"),
                });

                const root = await router.fetch(
                    new Request("https://example.com/public"),
                );
                const prefixed = await router.fetch(
                    new Request("https://example.com/admin/public"),
                );

                expect(root.status).toBe(200);
                expect(await root.text()).toBe("public");
                expect(prefixed.status).toBe(404);
            });
            test("Throw a TypeError when group is called without any arguments", () => {
                const invoke = router.group as unknown as () => void;

                expect(() => {
                    invoke.call(router);
                }).toThrow(TypeError);
            });
            test("Throw a TypeError when group is called with a prefix string but without a group callback", () => {
                const invoke = router.group as unknown as (
                    prefix: string,
                ) => void;

                expect(() => {
                    invoke.call(router, "/api");
                }).toThrow(TypeError);
            });
            test("Throw a TypeError when group is called with a prefix and a value that is not invocable", () => {
                const invoke = router.group as unknown as (
                    prefix: string,
                    group: object,
                ) => void;

                expect(() => {
                    invoke.call(router, "/api", {});
                }).toThrow(TypeError);
            });
        });
        describe("method: fetch", () => {
            describe("Route matching:", () => {
                test("Dispatch an incoming request to the endpoint whose URL pattern and HTTP method both match and return the response that handler produced", async () => {
                    router.endpoint({
                        url: "/dispatch/:name",
                        method: ["GET"],
                        handler: ({ req }) =>
                            HttpRes.json({
                                name: req.params()["name"],
                                method: req.method,
                            }),
                    });

                    const response = await router.fetch(
                        new Request("https://example.com/dispatch/eridu"),
                    );

                    expect(response.status).toBe(200);
                    expect(
                        (await response.json()) as Record<string, unknown>,
                    ).toEqual({
                        name: "eridu",
                        method: "GET",
                    });
                });
                test("Return a 404 response whose body is 'Not found' and Content-Type is text/html when no endpoint matches the request path", async () => {
                    router.endpoint({
                        url: "/known",
                        method: ["GET"],
                        handler: () => HttpRes.text("known"),
                    });

                    const response = await router.fetch(
                        new Request("https://example.com/unknown"),
                    );

                    expect(response.status).toBe(404);
                    expect(response.headers.get("content-type")).toBe(
                        "text/html",
                    );
                    expect(await response.text()).toBe("Not found");
                });
                test("Return a 404 response when the request path matches a registered endpoint but the request method is not registered for that path", async () => {
                    router.endpoint({
                        url: "/known-method",
                        method: ["GET"],
                        handler: () => HttpRes.text("known-method"),
                    });

                    const response = await router.fetch(
                        new Request("https://example.com/known-method", {
                            method: "DELETE",
                        }),
                    );

                    expect(response.status).toBe(404);
                });
                test("Ignore the query string when resolving a route so that only the URL path determines which endpoint handles the request", async () => {
                    router.endpoint({
                        url: "/query",
                        method: ["GET"],
                        handler: () => HttpRes.text("query"),
                    });

                    const response = await router.fetch(
                        new Request(
                            "https://example.com/query?filter=all&sort=desc",
                        ),
                    );

                    expect(response.status).toBe(200);
                    expect(await response.text()).toBe("query");
                });
                test("Ignore the URL fragment, host, and port when resolving a route so that matching depends on the path alone", async () => {
                    router.endpoint({
                        url: "/authority",
                        method: ["GET"],
                        handler: () => HttpRes.text("authority"),
                    });

                    const response = await router.fetch(
                        new Request(
                            "https://example.com:8443/authority#section",
                            {
                                method: "GET",
                            },
                        ),
                    );

                    expect(response.status).toBe(200);
                    expect(await response.text()).toBe("authority");
                });
                test("Resolve the request method case-insensitively so that a lowercase method reaches the same endpoint as its uppercase form", async () => {
                    router.endpoint({
                        url: "/case-insensitive",
                        method: ["get"],
                        handler: () => HttpRes.text("case-insensitive"),
                    });

                    const response = await router.fetch(
                        new Request("https://example.com/case-insensitive"),
                    );

                    expect(response.status).toBe(200);
                    expect(await response.text()).toBe("case-insensitive");
                });
            });
            describe("Response building:", () => {
                test("Return a 200 response when the matched handler returns a response builder without setting an explicit status", async () => {
                    router.endpoint({
                        url: "/default-status",
                        method: ["GET"],
                        handler: () => HttpRes.create().setBody("body"),
                    });

                    const response = await router.fetch(
                        new Request("https://example.com/default-status"),
                    );

                    expect(response.status).toBe(200);
                    expect(await response.text()).toBe("body");
                });
                test("Return the status, status text, headers, and body configured on the response builder to the caller", async () => {
                    router.endpoint({
                        url: "/full-response",
                        method: ["GET"],
                        handler: () =>
                            HttpRes.create()
                                .setStatus(203)
                                .setStatusText("Non-Authoritative")
                                .setHeader("X-Header", "value")
                                .setBody("details"),
                    });

                    const response = await router.fetch(
                        new Request("https://example.com/full-response"),
                    );

                    expect(response.status).toBe(203);
                    expect(response.statusText).toBe("Non-Authoritative");
                    expect(response.headers.get("x-header")).toBe("value");
                    expect(await response.text()).toBe("details");
                });
                test("Await the promise returned by an asynchronous handler before building the final Web API Response", async () => {
                    router.endpoint({
                        url: "/async-handler",
                        method: ["GET"],
                        handler: async () => {
                            await new Promise((resolve) =>
                                setTimeout(resolve, 5),
                            );
                            return HttpRes.text("async-handler");
                        },
                    });

                    const response = await router.fetch(
                        new Request("https://example.com/async-handler"),
                    );

                    expect(response.status).toBe(200);
                    expect(await response.text()).toBe("async-handler");
                });
            });
            describe("Error handling:", () => {
                test("Return a 500 response whose body is 'Unexpected error occurred' when the matched handler throws a value that is not an HttpError", async () => {
                    router.endpoint({
                        url: "/throws",
                        method: ["GET"],
                        handler: () => {
                            throw new Error("handler boom");
                        },
                    });

                    const response = await router.fetch(
                        new Request("https://example.com/throws"),
                    );

                    expect(response.status).toBe(500);
                    expect(await response.text()).toBe(
                        "Unexpected error occurred",
                    );
                });
                test("Return a 500 response when the matched handler rejects asynchronously with an error that is not an HttpError", async () => {
                    router.endpoint({
                        url: "/rejects",
                        method: ["GET"],
                        handler: async () => {
                            await Promise.resolve();
                            throw new Error("handler rejected");
                        },
                    });

                    const response = await router.fetch(
                        new Request("https://example.com/rejects"),
                    );

                    expect(response.status).toBe(500);
                    expect(await response.text()).toBe(
                        "Unexpected error occurred",
                    );
                });
                test("Return a JSON response containing the thrown HttpError name, status, message, and payload together with the matching HTTP status code", async () => {
                    router.endpoint({
                        url: "/http-error",
                        method: ["GET"],
                        handler: () => {
                            throw HttpError.create({
                                status: "403",
                                message: "Forbidden",
                                details: { reason: "no-access" },
                            });
                        },
                    });

                    const response = await router.fetch(
                        new Request("https://example.com/http-error"),
                    );

                    expect(response.status).toBe(403);
                    expect(
                        (await response.json()) as Record<string, unknown>,
                    ).toEqual({
                        name: "HttpError",
                        status: "403",
                        message: "Forbidden",
                        details: { reason: "no-access" },
                    });
                });
                test("Omit the payload property from the HttpError response body when the HttpError was created without a payload", async () => {
                    router.endpoint({
                        url: "/http-error-no-payload",
                        method: ["GET"],
                        handler: () => {
                            throw HttpError.create({
                                status: "409",
                                message: "Conflict",
                            });
                        },
                    });

                    const response = await router.fetch(
                        new Request(
                            "https://example.com/http-error-no-payload",
                        ),
                    );

                    const body = (await response.json()) as Record<
                        string,
                        unknown
                    >;
                    expect(body).toEqual({
                        name: "HttpError",
                        status: "409",
                        message: "Conflict",
                    });
                    expect("details" in body).toBe(false);
                });
                test("Set the HttpError headers on the response", async () => {
                    router.endpoint({
                        url: "/http-error-headers",
                        method: ["GET"],
                        handler: () => {
                            throw HttpError.create({
                                status: "429",
                                message: "Too many requests",
                                headers: { "Retry-After": "30" },
                            });
                        },
                    });

                    const response = await router.fetch(
                        new Request("https://example.com/http-error-headers"),
                    );

                    expect(response.status).toBe(429);
                    expect(response.headers.get("Retry-After")).toBe("30");
                });
                test("Return a 500 response when a middleware throws a value that is not an HttpError", async () => {
                    router.use(() => {
                        throw new Error("middleware boom");
                    });
                    router.endpoint({
                        url: "/middleware-throws",
                        method: ["GET"],
                        handler: () => HttpRes.text("never"),
                    });

                    const response = await router.fetch(
                        new Request("https://example.com/middleware-throws"),
                    );

                    expect(response.status).toBe(500);
                    expect(await response.text()).toBe(
                        "Unexpected error occurred",
                    );
                });
                test("Return the HttpError status and JSON error body when a middleware throws an HttpError before or after calling next", async () => {
                    router.use(() => {
                        throw HttpError.create({
                            status: "401",
                            message: "Unauthorized",
                        });
                    });
                    router.endpoint({
                        url: "/middleware-http-error",
                        method: ["GET"],
                        handler: () => HttpRes.text("never"),
                    });

                    const response = await router.fetch(
                        new Request(
                            "https://example.com/middleware-http-error",
                        ),
                    );

                    expect(response.status).toBe(401);
                    expect(
                        (await response.json()) as Record<string, unknown>,
                    ).toEqual({
                        name: "HttpError",
                        status: "401",
                        message: "Unauthorized",
                    });
                });
            });
            describe("Request isolation:", () => {
                test("Give every request its own response builder so that headers and status set while handling one request are not observed by another request", async () => {
                    router.endpoint({
                        url: "/own-builder",
                        method: ["GET"],
                        handler: () => {
                            const res = HttpRes.create();
                            const before = res.getHeader("X-Request-Header");
                            res.setHeader("X-Request-Header", "set");
                            return HttpRes.json({ before });
                        },
                    });

                    const first = await router.fetch(
                        new Request("https://example.com/own-builder"),
                    );
                    const second = await router.fetch(
                        new Request("https://example.com/own-builder"),
                    );

                    expect((await first.json()) as { before: unknown }).toEqual(
                        {
                            before: null,
                        },
                    );
                    expect(
                        (await second.json()) as { before: unknown },
                    ).toEqual({
                        before: null,
                    });
                });
                test("Give every request its own execution context so that values stored while handling one request are not visible while handling another request", async () => {
                    router.endpoint({
                        url: "/own-context",
                        method: ["GET"],
                        handler: ({ req }) => {
                            const before = req.context.get(USER);
                            req.context.put(USER, "stored");
                            return HttpRes.json({ before });
                        },
                    });

                    const first = await router.fetch(
                        new Request("https://example.com/own-context"),
                    );
                    const second = await router.fetch(
                        new Request("https://example.com/own-context"),
                    );

                    expect((await first.json()) as { before: unknown }).toEqual(
                        {
                            before: null,
                        },
                    );
                    expect(
                        (await second.json()) as { before: unknown },
                    ).toEqual({
                        before: null,
                    });
                });
                test("Handle concurrent requests independently so that the response of one request is unaffected by another request still in flight", async () => {
                    router.endpoint({
                        url: "/slow",
                        method: ["GET"],
                        handler: async () => {
                            const res = HttpRes.create();
                            res.setHeader("X-Request", "slow");
                            await new Promise((resolve) =>
                                setTimeout(resolve, 10),
                            );
                            return HttpRes.json({
                                request: res.getHeader("X-Request"),
                            });
                        },
                    });
                    router.endpoint({
                        url: "/fast",
                        method: ["GET"],
                        handler: () => {
                            const res = HttpRes.create();
                            res.setHeader("X-Request", "fast");
                            return HttpRes.json({
                                request: res.getHeader("X-Request"),
                            });
                        },
                    });

                    const [slow, fast] = await Promise.all([
                        router.fetch(new Request("https://example.com/slow")),
                        router.fetch(new Request("https://example.com/fast")),
                    ]);

                    expect((await slow.json()) as { request: string }).toEqual({
                        request: "slow",
                    });
                    expect((await fast.json()) as { request: string }).toEqual({
                        request: "fast",
                    });
                });
            });
            describe("Fetch binding:", () => {
                test("Expose the fetch function as a stable value that resolves routes correctly after it is detached from the router instance", async () => {
                    router.endpoint({
                        url: "/detached",
                        method: ["GET"],
                        handler: () => HttpRes.text("detached"),
                    });
                    const { fetch } = router;

                    const response = await fetch(
                        new Request("https://example.com/detached"),
                    );

                    expect(response.status).toBe(200);
                    expect(await response.text()).toBe("detached");
                });
            });
        });
        describe("static method: fromWinterTcHandler", () => {
            test("Make the underlying Web API Request available to a WinterTC handler adapted with HttpRouter.fromWinterTcHandler", async () => {
                const handler: WinterTcRequestHandler = async (incoming) => {
                    const isRequest = incoming instanceof Request;
                    await Promise.resolve();
                    return new Response(String(isRequest), {
                        headers: { "X-Is-Request": "yes" },
                    });
                };
                router.endpoint({
                    url: "/winter-request",
                    handler: HttpRouter.fromWinterTcHandler(handler),
                });

                const response = await router.fetch(
                    new Request("https://example.com/winter-request", {
                        method: "GET",
                    }),
                );

                expect(response.headers.get("x-is-request")).toBe("yes");
                expect(await response.text()).toBe("true");
            });
            test("Return the Response produced by a WinterTC handler adapted with HttpRouter.fromWinterTcHandler after converting it to the router response", async () => {
                const handler: WinterTcRequestHandler = async (incoming) => {
                    const path = new URL(incoming.url).pathname;
                    await Promise.resolve();
                    return new Response(`path:${path}`, {
                        status: 201,
                        headers: { "X-Winter": "yes" },
                    });
                };
                router.endpoint({
                    url: "/winter-response",
                    handler: HttpRouter.fromWinterTcHandler(handler),
                });

                const response = await router.fetch(
                    new Request("https://example.com/winter-response", {
                        method: "GET",
                    }),
                );

                expect(response.status).toBe(201);
                expect(response.headers.get("x-winter")).toBe("yes");
                expect(await response.text()).toBe("path:/winter-response");
            });
            test("Preserve redirect and error status codes returned by a WinterTC handler adapted with HttpRouter.fromWinterTcHandler", async () => {
                const handler: WinterTcRequestHandler = async () => {
                    await Promise.resolve();
                    return new Response(null, {
                        status: 307,
                        headers: { Location: "/target" },
                    });
                };
                router.endpoint({
                    url: "/winter-redirect",
                    handler: HttpRouter.fromWinterTcHandler(handler),
                });

                const response = await router.fetch(
                    new Request("https://example.com/winter-redirect", {
                        method: "GET",
                    }),
                );

                expect(response.status).toBe(307);
                expect(response.headers.get("location")).toBe("/target");
            });
        });
        describe("router setting:", () => {
            test("Construct a router using defaultHttpRouterAdapter() and dispatch requests through the resulting SmartRouter based adapter", async () => {
                router.endpoint({
                    url: "/default-adapter",
                    method: ["GET"],
                    handler: () => HttpRes.text("default-adapter"),
                });

                const response = await router.fetch(
                    new Request("https://example.com/default-adapter"),
                );

                expect(response.status).toBe(200);
                expect(await response.text()).toBe("default-adapter");
            });
            test("Dispatch requests through a router constructed with a custom Hono Router instance supplied through the router setting", async () => {
                const trieRouterModule =
                    await import("hono/router/trie-router");
                const instance = new HttpRouter({
                    router: new trieRouterModule.TrieRouter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                instance.endpoint({
                    url: "/custom-router",
                    method: ["GET"],
                    handler: () => HttpRes.text("custom-router"),
                });

                const response = await instance.fetch(
                    new Request("https://example.com/custom-router"),
                );

                expect(response.status).toBe(200);
                expect(await response.text()).toBe("custom-router");
            });
            test("Carry the group prefix and inherited middlewares through the execution context supplied in the settings", async () => {
                const middleware = vi.fn<HttpMiddlewareFn>(async ({ next }) => {
                    return await next();
                });
                const instance = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                instance.group("/admin", () => {
                    instance.use(middleware);
                    instance.endpoint({
                        url: "/panel",
                        method: ["GET"],
                        handler: () => HttpRes.text("panel"),
                    });
                });

                const response = await instance.fetch(
                    new Request("https://example.com/admin/panel"),
                );

                expect(response.status).toBe(200);
                expect(await response.text()).toBe("panel");
                expect(middleware).toHaveBeenCalledTimes(1);
            });
        });
    },
);
