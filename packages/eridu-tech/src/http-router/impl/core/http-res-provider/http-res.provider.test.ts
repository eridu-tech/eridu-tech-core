import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { NotFoundExecutionContextError } from "@/execution-context/contracts/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/impl/adapters/als-execution-context-adapter/_module-exports.js";
import { executionContextProvider } from "@/execution-context/impl/core/_module-exports.js";
import {
    HttpRes,
    ProxyHttpRes,
    defaultHttpRouterAdapter,
    httpResProvider,
    httpRouterProvider,
} from "@/http-router/impl/core/_module-exports.js";

import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { IHttpRes, IHttpRouter } from "@/http-router/contracts/_module-exports.js";

describe("function: httpResProvider", { tags: ["Memory", "Core", "Impl", "HttpRouter"] }, () => {
    let container: Container;
    let executionContext: IExecutionContext;
    let httpRouter: IHttpRouter;
    let httpRes: IHttpRes;

    beforeEach(async () => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
        const { executionContext: executionContextToken } = container.registerProvider(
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
        const { httpRes: httpResToken } = container.registerProvider(
            httpResProvider({
                executionContext: executionContextToken,
                httpRouter: httpRouterToken,
            }),
        );

        await container.init();

        executionContext = container.resolveOrFail(executionContextToken);
        httpRouter = container.resolveOrFail(httpRouterToken);
        httpRes = container.resolveOrFail(httpResToken);
    });
    afterEach(async () => {
        vi.restoreAllMocks();
        await container.deInit();
    });

    test("Should register and resolve a ProxyHttpRes", () => {
        expect(httpRes).toBeInstanceOf(ProxyHttpRes);
    });
    test("Should store the response returned by the handler and return it", async () => {
        const handlerResponse = HttpRes.text("created").setStatus(201);
        const putSpy = vi.spyOn(executionContext, "put");
        httpRouter.endpoint({
            url: "/users",
            method: ["POST"],
            handler: () => handlerResponse,
        });

        const response = await httpRouter.fetch(
            new Request("https://example.com/users", {
                method: "POST",
            }),
        );

        expect(response.status).toBe(201);
        expect(await response.text()).toBe("created");
        expect(putSpy).toHaveBeenCalledWith(expect.anything(), handlerResponse);
    });
    test("Should store the response returned by a middleware", async () => {
        const middlewareResponse = HttpRes.json({ source: "middleware" }).setStatus(202);
        const putSpy = vi.spyOn(executionContext, "put");
        httpRouter.use(() => middlewareResponse);
        httpRouter.endpoint({
            url: "/middleware",
            method: ["POST"],
            handler: () => HttpRes.text("handler"),
        });

        const response = await httpRouter.fetch(
            new Request("https://example.com/middleware", {
                method: "POST",
            }),
        );

        expect(response.status).toBe(202);
        expect(await response.json()).toEqual({ source: "middleware" });
        expect(putSpy).toHaveBeenCalledWith(expect.anything(), middlewareResponse);
    });
    test("Should store each response returned by sequential requests", async () => {
        const firstResponse = HttpRes.text("first");
        const secondResponse = HttpRes.text("second");
        const putSpy = vi.spyOn(executionContext, "put");
        httpRouter.endpoint({
            url: "/echo",
            method: ["GET", "POST"],
            handler: ({ req }) => (req.method === "POST" ? secondResponse : firstResponse),
        });

        const first = await httpRouter.fetch(new Request("https://example.com/echo"));
        const second = await httpRouter.fetch(
            new Request("https://example.com/echo", {
                method: "POST",
            }),
        );

        expect(await first.text()).toBe("first");
        expect(await second.text()).toBe("second");
        expect(putSpy).toHaveBeenNthCalledWith(1, expect.anything(), firstResponse);
        expect(putSpy).toHaveBeenNthCalledWith(2, expect.anything(), secondResponse);
    });
    test("Should throw when accessed outside an active request", () => {
        expect(() => {
            return httpRes.buildWebRes();
        }).toThrow(NotFoundExecutionContextError);
    });
});
