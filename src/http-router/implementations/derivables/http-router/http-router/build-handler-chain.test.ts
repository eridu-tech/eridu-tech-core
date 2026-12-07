import { describe, expect, test } from "vitest";

import { HttpReq } from "@/http-router/implementations/derivables/http-router/http-req/_module.js";
import { HttpRes } from "@/http-router/implementations/derivables/http-router/http-res/_module.js";
import { buildHandlerChain } from "@/http-router/implementations/derivables/http-router/http-router/build-handler-chain.js";

import type {
    IHttpReq,
    StringInputs,
} from "@/http-router/contracts/_module-exports.js";
import type {
    EndpointEntry,
    MiddlewareEntry,
} from "@/http-router/implementations/derivables/http-router/http-router/types.js";

describe(
    "function: buildHandlerChain",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        function createHttpReq(
            path = "/users/3",
            rawParams: StringInputs = {},
        ): IHttpReq {
            return HttpReq.fromWebReq(
                new Request(`https://example.com${path}`),
                { internalRawParams: rawParams },
            );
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

            const httpRes = await buildHandlerChain({
                request: createHttpReq("/users/3", { id: "3" }),
                endpointMatch: [endpoint, {}],
                middlewareMatches: [],
            });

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

            await buildHandlerChain({
                request: createHttpReq(),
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
            const endpoint = createEndpoint(() => HttpRes.text("ok"));
            const middleware = createMiddleware(async ({ next }) => {
                const response = await next();
                return response.setHeader("X-Middleware", "yes");
            });

            const httpRes = await buildHandlerChain({
                request: createHttpReq(),
                endpointMatch: [endpoint, {}],
                middlewareMatches: [[middleware, {}]],
            });

            expect(httpRes.getHeader("X-Middleware")).toBe("yes");
        });
    },
);
