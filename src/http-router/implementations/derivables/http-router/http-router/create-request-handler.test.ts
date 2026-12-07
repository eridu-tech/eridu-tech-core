import { TrieRouter } from "hono/router/trie-router";
import { describe, expect, test } from "vitest";

import { HttpRes } from "@/http-router/implementations/derivables/http-router/http-res/_module.js";
import { createWinterTcRequestHandler } from "@/http-router/implementations/derivables/http-router/http-router/create-request-handler.js";

import type {
    EndpointEntry,
    MiddlewareEntry,
    RouterEntry,
} from "@/http-router/implementations/derivables/http-router/http-router/types.js";

describe(
    "function: createRequestHandler",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        function createEndpoint(): EndpointEntry {
            return {
                type: "endpoint",
                endpoint: {
                    url: "/users/:id",
                    handler: ({ req }) => HttpRes.json(req.params()),
                },
            };
        }

        function createMiddleware(): MiddlewareEntry {
            return {
                type: "middleware",
                middleware: async ({ next }) => {
                    const response = await next();
                    return response.setHeader("X-Middleware", "yes");
                },
            };
        }

        function createRequest(path = "/users/3"): Request {
            return new Request(`https://example.com${path}`);
        }

        test("Should respond with 404 when no route matches", async () => {
            const handler = createWinterTcRequestHandler(
                new TrieRouter<RouterEntry>(),
            );

            const response = await handler(createRequest("/missing"));

            expect(response.status).toBe(404);
        });

        test("Should respond with the endpoint response", async () => {
            const router = new TrieRouter<RouterEntry>();
            router.add("get", "/users/:id", createEndpoint());
            const handler = createWinterTcRequestHandler(router);

            const response = await handler(createRequest());

            expect(response.status).toBe(200);
            await expect(response.json()).resolves.toEqual({ id: "3" });
        });

        test("Should apply the matched middleware", async () => {
            const router = new TrieRouter<RouterEntry>();
            router.add("get", "/users/:id", createMiddleware());
            router.add("get", "/users/:id", createEndpoint());
            const handler = createWinterTcRequestHandler(router);

            const response = await handler(createRequest());

            expect(response.headers.get("x-middleware")).toBe("yes");
        });
    },
);
