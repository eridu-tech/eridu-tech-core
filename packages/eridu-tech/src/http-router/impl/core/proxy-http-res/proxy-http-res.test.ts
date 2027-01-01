import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import {
    contextToken,
    NotFoundExecutionContextError,
} from "@/execution-context/contracts/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/impl/adapters/als-execution-context-adapter/als-execution-context.adapter.js";
import { ExecutionContext } from "@/execution-context/impl/core/execution-context/execution-context.js";
import { HttpRes } from "@/http-router/impl/core/http-router/http-res/http-res.js";
import { ProxyHttpRes } from "@/http-router/impl/core/proxy-http-res/proxy-http-res.js";

import type { DiToken } from "@/di/contracts/_module-exports.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { IHttpRes } from "@/http-router/contracts/_module-exports.js";

const CURRENT_RES = contextToken<IHttpRes>("HttpRes");

describe("class: ProxyHttpRes", { tags: ["Memory", "Core", "Impl", "HttpRouter"] }, () => {
    describe("IExecutionContext proxy", () => {
        let executionContext: ExecutionContext;
        let proxy: ProxyHttpRes;

        beforeEach(() => {
            executionContext = new ExecutionContext({
                adapter: new AlsExecutionContextAdapter(),
            });
            proxy = new ProxyHttpRes({
                get: () => {
                    return executionContext.getOrFail(CURRENT_RES);
                },
            });
        });

        test("Should resolve the response stored in the IExecutionContext:", () => {
            const res = HttpRes.create()
                .setStatus(201)
                .setStatusText("Created")
                .setHeader("x-response-id", "res-1");

            const result = executionContext.run(() => {
                executionContext.put(CURRENT_RES, res);

                return {
                    status: proxy.buildWebRes().status,
                    statusText: proxy.buildWebRes().statusText,
                    responseId: proxy.getHeader("x-response-id"),
                };
            });

            expect(result).toStrictEqual({
                status: 201,
                statusText: "Created",
                responseId: "res-1",
            });
        });
        test("Should resolve the response again on every access:", () => {
            const first = executionContext.run(() => {
                executionContext.put(
                    CURRENT_RES,
                    HttpRes.create().setHeader("x-response", "first").setStatus(201),
                );
                return {
                    status: proxy.buildWebRes().status,
                    response: proxy.getHeader("x-response"),
                };
            });
            const second = executionContext.run(() => {
                executionContext.put(
                    CURRENT_RES,
                    HttpRes.create().setHeader("x-response", "second").setStatus(202),
                );
                return {
                    status: proxy.buildWebRes().status,
                    response: proxy.getHeader("x-response"),
                };
            });

            expect(first).toStrictEqual({
                status: 201,
                response: "first",
            });
            expect(second).toStrictEqual({
                status: 202,
                response: "second",
            });
        });
        test("Should delegate setters and return the proxy for chaining:", () => {
            const res = HttpRes.create();

            const result = executionContext.run(() => {
                executionContext.put(CURRENT_RES, res);

                return proxy
                    .setContentType("application/json")
                    .setHeader("x-response-id", "res-1")
                    .setStatus(201)
                    .setBody("created");
            });
            const webRes = res.buildWebRes();

            expect(result).toBe(proxy);
            expect(webRes.status).toBe(201);
            expect(webRes.headers.get("Content-Type")).toBe("application/json");
            expect(webRes.headers.get("x-response-id")).toBe("res-1");
        });
        test("Should delegate header reads and cookie checks:", () => {
            const res = HttpRes.create()
                .setHeader("x-response-id", "res-1")
                .putCookie("session", "abc");

            const result = executionContext.run(() => {
                executionContext.put(CURRENT_RES, res);

                return {
                    responseId: proxy.getHeader("x-response-id"),
                    missing: proxy.getHeader("missing"),
                    hasCookies: proxy.hasCookies(),
                    hasSession: proxy.hasCookies("session"),
                    hasMissing: proxy.hasCookies("missing"),
                };
            });

            expect(result).toStrictEqual({
                responseId: "res-1",
                missing: null,
                hasCookies: true,
                hasSession: true,
                hasMissing: false,
            });
        });
        test("Should delegate response building:", async () => {
            const res = HttpRes.create().setStatus(202).setBody("response body");

            const result = await executionContext.run(async () => {
                executionContext.put(CURRENT_RES, res);
                const webRes = proxy.buildWebRes();

                return {
                    status: webRes.status,
                    body: await webRes.text(),
                };
            });

            expect(result).toStrictEqual({
                status: 202,
                body: "response body",
            });
        });
        test("Should throw when the IExecutionContext has no response:", () => {
            expect(() => {
                executionContext.run(() => proxy.buildWebRes());
            }).toThrow(NotFoundExecutionContextError);
        });
    });

    describe("IContainer -> IExecutionContext proxy", () => {
        let executionContextToken: DiToken<IExecutionContext>;
        let resToken: DiToken<IHttpRes>;

        let container: Container;
        let executionContext: ExecutionContext;

        beforeEach(async () => {
            executionContext = new ExecutionContext({
                adapter: new AlsExecutionContextAdapter(),
            });
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
            executionContextToken = container.registerFactory({
                label: "executionContext",
                deps: {},
                factory: () => executionContext,
            });
            resToken = container.registerFactory({
                label: "proxyHttpRes",
                deps: {
                    executionContextProxy: executionContextToken,
                },
                factory: ({ executionContextProxy }) =>
                    new ProxyHttpRes({
                        get: () => executionContextProxy.getOrFail(CURRENT_RES),
                    }),
            });
            await container.init();
        });

        test("Should resolve the current response in each IExecutionContext scope:", () => {
            const first = executionContext.run(() => {
                executionContext.put(
                    CURRENT_RES,
                    HttpRes.create().setHeader("x-response", "first").setStatus(201),
                );
                const res = container.resolveOrFail(resToken);
                return {
                    status: res.buildWebRes().status,
                    response: res.getHeader("x-response"),
                };
            });
            const second = executionContext.run(() => {
                executionContext.put(
                    CURRENT_RES,
                    HttpRes.create().setHeader("x-response", "second").setStatus(202),
                );
                const res = container.resolveOrFail(resToken);
                return {
                    status: res.buildWebRes().status,
                    response: res.getHeader("x-response"),
                };
            });

            expect(first).toStrictEqual({
                status: 201,
                response: "first",
            });
            expect(second).toStrictEqual({
                status: 202,
                response: "second",
            });
        });
        test("Should reuse the same singleton instance across scopes:", () => {
            const first = container.resolveOrFail(resToken);
            const second = executionContext.run(() => {
                return container.resolveOrFail(resToken);
            });

            expect(second).toBe(first);
        });
        test("Should resolve the response lazily when it is first accessed:", () => {
            const res = container.resolveOrFail(resToken);

            const result = executionContext.run(() => {
                executionContext.put(
                    CURRENT_RES,
                    HttpRes.create().setStatus(204).setHeader("x-response", "lazy"),
                );

                return {
                    status: res.buildWebRes().status,
                    response: res.getHeader("x-response"),
                };
            });

            expect(result).toStrictEqual({
                status: 204,
                response: "lazy",
            });
        });
        test("Should throw when the IExecutionContext has no response:", () => {
            expect(() => {
                return container.resolveOrFail(resToken).buildWebRes();
            }).toThrow(NotFoundExecutionContextError);
        });
    });
});
