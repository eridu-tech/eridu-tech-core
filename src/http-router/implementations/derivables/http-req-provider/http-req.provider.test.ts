import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { diToken } from "@/di/contracts/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { executionContextProvider } from "@/execution-context/implementations/derivables/_module-exports.js";
import {
    HttpRes,
    ProxyHttpReq,
    defaultHttpRouterAdapter,
    httpReqProvider,
    httpRouterProvider,
} from "@/http-router/implementations/derivables/_module-exports.js";

import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type {
    IHttpReq,
    IHttpRouter,
} from "@/http-router/contracts/_module-exports.js";

const CURRENT_REQUEST = diToken<IHttpReq>("HttpReq");

describe(
    "function: httpReqProvider",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        let container: Container;
        let executionContext: IExecutionContext;
        let httpRouter: IHttpRouter;
        let httpReq: IHttpReq;

        beforeEach(async () => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
            const { executionContext: executionContextToken } =
                container.registerProvider(
                    executionContextProvider({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                );
            const { httpRouter: httpRouterToken } = container.registerProvider(
                httpRouterProvider({
                    router: defaultHttpRouterAdapter(),
                    executionContext: executionContextToken,
                }),
            );
            const { httpReq: httpReqToken } = container.registerProvider(
                httpReqProvider({
                    executionContext: executionContextToken,
                    httpRouter: httpRouterToken,
                    httpReq: CURRENT_REQUEST,
                }),
            );

            await container.init();

            executionContext = container.resolveOrFail(executionContextToken);
            httpRouter = container.resolveOrFail(httpRouterToken);
            httpReq = container.resolveOrFail(httpReqToken);
        });
        afterEach(async () => {
            await container.deInit();
        });

        test("Should register and resolve a ProxyHttpReq", () => {
            expect(httpReq).toBeInstanceOf(ProxyHttpReq);
        });
        test("Should bind the incoming request to the execution context under the configured httpReq token so the proxy exposes it inside the handler", async () => {
            httpRouter.endpoint({
                url: "/users",
                method: ["POST"],
                handler: ({ req }) =>
                    HttpRes.json({
                        url: httpReq.url,
                        method: httpReq.method,
                        storedRequestIsCurrentRequest:
                            executionContext.get(CURRENT_REQUEST) === req,
                    }),
            });

            const response = await httpRouter.fetch(
                new Request("https://example.com/users?page=2", {
                    method: "POST",
                }),
            );

            expect(await response.json()).toEqual({
                url: "https://example.com/users?page=2",
                method: "POST",
                storedRequestIsCurrentRequest: true,
            });
        });
        test("Should expose the current request through httpReq inside a middleware", async () => {
            httpRouter.use(() =>
                HttpRes.json({
                    url: httpReq.url,
                    method: httpReq.method,
                }),
            );
            httpRouter.endpoint({
                url: "/middleware",
                method: ["POST"],
                handler: () => HttpRes.text("handler"),
            });

            const response = await httpRouter.fetch(
                new Request("https://example.com/middleware?page=2", {
                    method: "POST",
                }),
            );

            expect(await response.json()).toEqual({
                url: "https://example.com/middleware?page=2",
                method: "POST",
            });
        });
        test("Should resolve the proxy to the current request for each sequential request", async () => {
            httpRouter.endpoint({
                url: "/echo",
                method: ["GET", "POST"],
                handler: () =>
                    HttpRes.json({
                        url: httpReq.url,
                        method: httpReq.method,
                    }),
            });

            const first = await httpRouter.fetch(
                new Request("https://example.com/echo?first=1"),
            );
            const second = await httpRouter.fetch(
                new Request("https://example.com/echo?second=2", {
                    method: "POST",
                }),
            );

            expect(await first.json()).toEqual({
                url: "https://example.com/echo?first=1",
                method: "GET",
            });
            expect(await second.json()).toEqual({
                url: "https://example.com/echo?second=2",
                method: "POST",
            });
        });
    },
);
