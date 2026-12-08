import { describe, expect, test } from "vitest";

import { HttpReq } from "@/http-router/implementations/derivables/http-router/http-req/_module.js";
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
        test("Should run the endpoint handler with the resolved params", async () => {
            const endpoint: EndpointEntry = {
                type: "endpoint",
                endpoint: {
                    url: "/users/:id",
                    handler: ({ req }) => HttpRes.json(req.params()),
                },
            };

            const httpRes = await buildHandlerChain({
                request: HttpReq.fromWebReq(
                    new Request("https://example.com/users/3"),
                    { internalRawParams: { id: "3" } },
                ),
                endpointMatch: [endpoint, {}],
                middlewareMatches: [],
            });

            await expect(httpRes.buildWebRes().json()).resolves.toEqual({
                id: "3",
            });
        });

        test("Should run the middleware around the handler in order", async () => {
            const order: Array<string> = [];
            const endpoint: EndpointEntry = {
                type: "endpoint",
                endpoint: {
                    url: "/users/:id",
                    handler: () => {
                        order.push("handler");
                        return HttpRes.text("ok");
                    },
                },
            };
            const createRecordingMiddleware = (
                label: string,
            ): MiddlewareEntry => ({
                type: "middleware",
                middleware: async ({ next }) => {
                    order.push(`${label}:before`);
                    const response = await next();
                    order.push(`${label}:after`);
                    return response;
                },
            });

            await buildHandlerChain({
                request: HttpReq.fromWebReq(
                    new Request("https://example.com/users/3"),
                    { internalRawParams: {} },
                ),
                endpointMatch: [endpoint, {}],
                middlewareMatches: [
                    [createRecordingMiddleware("first"), {}],
                    [createRecordingMiddleware("second"), {}],
                ],
            });

            expect(order).toEqual([
                "first:before",
                "second:before",
                "handler",
                "second:after",
                "first:after",
            ]);
        });

        test("Should let the middleware modify the handler response", async () => {
            const endpoint: EndpointEntry = {
                type: "endpoint",
                endpoint: {
                    url: "/users/:id",
                    handler: () => HttpRes.text("ok"),
                },
            };
            const middleware: MiddlewareEntry = {
                type: "middleware",
                middleware: async ({ next }) => {
                    const response = await next();
                    return response.setHeader("X-Middleware", "yes");
                },
            };

            const httpRes = await buildHandlerChain({
                request: HttpReq.fromWebReq(
                    new Request("https://example.com/users/3"),
                    { internalRawParams: {} },
                ),
                endpointMatch: [endpoint, {}],
                middlewareMatches: [[middleware, {}]],
            });

            expect(httpRes.getHeader("X-Middleware")).toBe("yes");
        });
    },
);
