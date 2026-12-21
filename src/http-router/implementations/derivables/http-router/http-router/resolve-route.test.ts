import { TrieRouter } from "hono/router/trie-router";
import { describe, expect, test } from "vite-plus/test";

import { HttpRes } from "@/http-router/implementations/derivables/http-router/http-res/_module.js";
import { resolveRoute } from "@/http-router/implementations/derivables/http-router/http-router/resolve-route.js";

import type {
    EndpointEntry,
    MiddlewareEntry,
    RouterEntry,
} from "@/http-router/implementations/derivables/http-router/http-router/types.js";

describe(
    "function: resolveRoute",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return null when no route matches", () => {
            const router = new TrieRouter<RouterEntry>();
            const request = new Request("https://example.com/missing");

            expect(
                resolveRoute({
                    router,
                    method: request.method,
                    url: request.url,
                }),
            ).toBeNull();
        });

        test("Should return null when the method does not match", () => {
            const router = new TrieRouter<RouterEntry>();
            const request = new Request("https://example.com/users/3");
            const endpoint: EndpointEntry = {
                type: "endpoint",
                endpoint: {
                    url: "/users/:id",
                    handler: () => HttpRes.text("ok"),
                },
            };
            router.add("post", "/users/:id", endpoint);

            expect(
                resolveRoute({
                    router,
                    method: request.method,
                    url: request.url,
                }),
            ).toBeNull();
        });

        test("Should resolve the endpoint match", () => {
            const router = new TrieRouter<RouterEntry>();
            const request = new Request("https://example.com/users/3");
            const endpoint: EndpointEntry = {
                type: "endpoint",
                endpoint: {
                    url: "/users/:id",
                    handler: () => HttpRes.text("ok"),
                },
            };
            router.add("get", "/users/:id", endpoint);

            const result = resolveRoute({
                router,
                method: request.method,
                url: request.url,
            });

            expect(result?.endpointMatch[0]).toBe(endpoint);
            expect(result?.middlewareMatches).toEqual([]);
        });

        test("Should collect the middleware before the endpoint", () => {
            const router = new TrieRouter<RouterEntry>();
            const request = new Request("https://example.com/users/3");
            const middleware: MiddlewareEntry = {
                type: "middleware",
                middleware: ({ next }) => next(),
            };
            const endpoint: EndpointEntry = {
                type: "endpoint",
                endpoint: {
                    url: "/users/:id",
                    handler: () => HttpRes.text("ok"),
                },
            };
            router.add("get", "/users/:id", middleware);
            router.add("get", "/users/:id", endpoint);

            const result = resolveRoute({
                router,
                method: request.method,
                url: request.url,
            });

            expect(result?.middlewareMatches).toHaveLength(1);
            expect(result?.middlewareMatches[0]?.[0]).toBe(middleware);
        });

        test("Should canonicalize trailing slashes", () => {
            const router = new TrieRouter<RouterEntry>();
            const request = new Request("https://example.com/users/3/");
            const endpoint: EndpointEntry = {
                type: "endpoint",
                endpoint: {
                    url: "/users/:id",
                    handler: () => HttpRes.text("ok"),
                },
            };
            router.add("get", "/users/:id", endpoint);

            expect(
                resolveRoute({
                    router,
                    method: request.method,
                    url: request.url,
                }),
            ).not.toBeNull();
        });
    },
);
