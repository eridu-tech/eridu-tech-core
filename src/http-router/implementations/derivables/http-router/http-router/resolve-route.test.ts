import { TrieRouter } from "hono/router/trie-router";
import { describe, expect, test } from "vitest";

import { HttpRes } from "@/http-router/implementations/derivables/http-router/http-res/_module.js";
import { resolveRoute } from "@/http-router/implementations/derivables/http-router/http-router/resolve-route.js";

import type { Router } from "hono/router";

import type { ResolveRouteSettings } from "@/http-router/implementations/derivables/http-router/http-router/resolve-route.js";
import type {
    EndpointEntry,
    MiddlewareEntry,
    RouterEntry,
} from "@/http-router/implementations/derivables/http-router/http-router/types.js";

describe(
    "function: resolveRoute",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        function createEndpoint(): EndpointEntry {
            return {
                type: "endpoint",
                endpoint: {
                    url: "/users/:id",
                    handler: () => HttpRes.text("ok"),
                },
            };
        }

        function createMiddleware(): MiddlewareEntry {
            return {
                type: "middleware",
                middleware: ({ next }) => next(),
            };
        }

        function createSettings(
            router: Router<RouterEntry>,
            path = "/users/3",
        ): ResolveRouteSettings {
            const request = new Request(`https://example.com${path}`);
            return { router, method: request.method, url: request.url };
        }

        test("Should return null when no route matches", () => {
            const router = new TrieRouter<RouterEntry>();

            expect(resolveRoute(createSettings(router, "/missing"))).toBeNull();
        });

        test("Should return null when the method does not match", () => {
            const router = new TrieRouter<RouterEntry>();
            router.add("post", "/users/:id", createEndpoint());

            expect(resolveRoute(createSettings(router))).toBeNull();
        });

        test("Should resolve the endpoint match", () => {
            const router = new TrieRouter<RouterEntry>();
            const endpoint = createEndpoint();
            router.add("get", "/users/:id", endpoint);

            const result = resolveRoute(createSettings(router));

            expect(result?.endpointMatch[0]).toBe(endpoint);
            expect(result?.middlewareMatches).toEqual([]);
        });

        test("Should collect the middleware before the endpoint", () => {
            const router = new TrieRouter<RouterEntry>();
            const middleware = createMiddleware();
            router.add("get", "/users/:id", middleware);
            router.add("get", "/users/:id", createEndpoint());

            const result = resolveRoute(createSettings(router));

            expect(result?.middlewareMatches).toHaveLength(1);
            expect(result?.middlewareMatches[0]?.[0]).toBe(middleware);
        });

        test("Should canonicalize trailing slashes", () => {
            const router = new TrieRouter<RouterEntry>();
            router.add("get", "/users/:id", createEndpoint());

            expect(
                resolveRoute(createSettings(router, "/users/3/")),
            ).not.toBeNull();
        });
    },
);
