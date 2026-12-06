import { describe, expect, test } from "vitest";

import { HttpRes } from "@/http-router/implementations/derivables/http-router/http-res/_module.js";
import { buildHandlerChain } from "@/http-router/implementations/derivables/http-router/http-router/build-handler-chain.js";

import type {
    EndpointEntry,
    MiddlewareEntry,
} from "@/http-router/implementations/derivables/http-router/http-router/types.js";

describe(
    "function: buildHandlerChain",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        function createRequest(path = "/users/3"): Request {
            return new Request(`https://example.com${path}`);
        }

        function createEndpoint(
            handler: EndpointEntry["endpoint"]["handler"],
        ): EndpointEntry {
            return {
                type: "endpoint",
                endpoint: { url: "/users/:id", handler },
            };
        }

        function createMiddleware(
            middleware: MiddlewareEntry["middleware"],
        ): MiddlewareEntry {
            return { type: "middleware", middleware };
        }

        test("Should run the endpoint handler with the resolved params", async () => {
            const endpoint = createEndpoint(({ req }) =>
                HttpRes.json(req.params()),
            );

            const httpRes = await buildHandlerChain(
                createRequest(),
                { id: "3" },
                [endpoint, {}],
                [],
            );

            await expect(httpRes.buildWebRes().json()).resolves.toEqual({
                id: "3",
            });
        });

        test("Should run the middleware around the handler in order", async () => {
            const order: Array<string> = [];
            const endpoint = createEndpoint(() => {
                order.push("handler");
                return HttpRes.text("ok");
            });
            const createRecordingMiddleware = (
                label: string,
            ): MiddlewareEntry =>
                createMiddleware(async ({ next }) => {
                    order.push(`${label}:before`);
                    const response = await next();
                    order.push(`${label}:after`);
                    return response;
                });

            await buildHandlerChain(
                createRequest(),
                {},
                [endpoint, {}],
                [
                    [createRecordingMiddleware("first"), {}],
                    [createRecordingMiddleware("second"), {}],
                ],
            );

            expect(order).toEqual([
                "first:before",
                "second:before",
                "handler",
                "second:after",
                "first:after",
            ]);
        });

        test("Should let the middleware modify the handler response", async () => {
            const endpoint = createEndpoint(() => HttpRes.text("ok"));
            const middleware = createMiddleware(async ({ next }) => {
                const response = await next();
                return response.setHeader("X-Middleware", "yes");
            });

            const httpRes = await buildHandlerChain(
                createRequest(),
                {},
                [endpoint, {}],
                [[middleware, {}]],
            );

            expect(httpRes.getHeader("X-Middleware")).toBe("yes");
        });
    },
);
