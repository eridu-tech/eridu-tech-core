/**
 * @module HttpRouter
 */

import { beforeEach, describe, expect, test } from "vitest";
import { z } from "zod";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import {
    contextToken,
    NotFoundExecutionContextError,
} from "@/execution-context/contracts/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/als-execution-context-adapter.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/execution-context/execution-context.js";
import { HttpReq } from "@/http-router/implementations/derivables/http-router/http-req/http-req.js";
import { ProxyHttpReq } from "@/http-router/implementations/derivables/proxy-http-req/proxy-http-req.js";
import { resolveStream } from "@/test-utilities/functions/resolve-stream.js";

import type { DiToken } from "@/di/contracts/_module-exports.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { IHttpReq } from "@/http-router/contracts/_module-exports.js";

const CURRENT_REQ = contextToken<IHttpReq>("HttpReq");

describe(
    "class: ProxyHttpReq",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        describe("IExecutionContext proxy", () => {
            let executionContext: ExecutionContext;
            let proxy: ProxyHttpReq;

            beforeEach(() => {
                executionContext = new ExecutionContext({
                    adapter: new AlsExecutionContextAdapter(),
                });
                proxy = new ProxyHttpReq({
                    get: () => {
                        return executionContext.getOrFail(CURRENT_REQ);
                    },
                });
            });

            test("Should resolve the request stored in the IExecutionContext:", () => {
                const req = HttpReq.test("/users/:id")
                    .setMethod("POST")
                    .setParams({ id: "42" })
                    .build();

                const result = executionContext.run(() => {
                    executionContext.put(CURRENT_REQ, req);

                    return {
                        method: proxy.method,
                        url: proxy.url,
                        params: proxy.params(),
                    };
                });

                expect(result).toStrictEqual({
                    method: "POST",
                    url: "https://test.local/users/:id",
                    params: { id: "42" },
                });
            });
            test("Should resolve the request again on every access:", () => {
                const first = executionContext.run(() => {
                    executionContext.put(
                        CURRENT_REQ,
                        HttpReq.test("/first").build(),
                    );
                    return proxy.url;
                });
                const second = executionContext.run(() => {
                    executionContext.put(
                        CURRENT_REQ,
                        HttpReq.test("/second").setMethod("DELETE").build(),
                    );
                    return {
                        url: proxy.url,
                        method: proxy.method,
                    };
                });

                expect(first).toBe("https://test.local/first");
                expect(second).toStrictEqual({
                    url: "https://test.local/second",
                    method: "DELETE",
                });
            });
            test("Should delegate cookies, search params, and headers:", () => {
                const req = HttpReq.test("/search")
                    .setSearchParams({ q: "hello" })
                    .addHeader("x-request-id", "req-1")
                    .addCookie("session", "abc")
                    .build();

                const result = executionContext.run(() => {
                    executionContext.put(CURRENT_REQ, req);

                    return {
                        cookies: proxy.cookies(),
                        searchParams: proxy.searchParams(),
                        headers: proxy.headers(),
                    };
                });

                expect(result.cookies).toStrictEqual({ session: "abc" });
                expect(result.searchParams).toStrictEqual({ q: "hello" });
                expect(result.headers).toMatchObject({
                    "x-request-id": "req-1",
                });
            });
            test("Should pass schemas through to the request:", async () => {
                const req = HttpReq.test("/users/:id")
                    .setMethod("POST")
                    .setParams({ id: "42" })
                    .setSearchParams({ page: "2" })
                    .addHeader("x-request-id", "req-1")
                    .addCookie("session", "abc")
                    .setJson({ name: "Ada" })
                    .build();

                const result = await executionContext.run(async () => {
                    executionContext.put(CURRENT_REQ, req);

                    return {
                        params: proxy.params(z.object({ id: z.string() })),
                        searchParams: proxy.searchParams(
                            z.object({ page: z.string() }),
                        ),
                        cookies: proxy.cookies(
                            z.object({ session: z.string() }),
                        ),
                        headers: proxy.headers(
                            z.object({ "x-request-id": z.string() }),
                        ),
                        json: await proxy.json(z.object({ name: z.string() })),
                    };
                });

                expect(result).toStrictEqual({
                    params: { id: "42" },
                    searchParams: { page: "2" },
                    cookies: { session: "abc" },
                    headers: { "x-request-id": "req-1" },
                    json: { name: "Ada" },
                });
            });
            test("Should delegate the body readers:", async () => {
                const result = await executionContext.run(async () => {
                    executionContext.put(
                        CURRENT_REQ,
                        HttpReq.test("/text")
                            .setMethod("POST")
                            .setBody("hello")
                            .build(),
                    );
                    const text = await proxy.text();

                    executionContext.put(
                        CURRENT_REQ,
                        HttpReq.test("/bytes")
                            .setMethod("POST")
                            .setBody("hello")
                            .build(),
                    );
                    const bytes = await proxy.bytes();

                    executionContext.put(
                        CURRENT_REQ,
                        HttpReq.test("/array-buffer")
                            .setMethod("POST")
                            .setBody("hello")
                            .build(),
                    );
                    const arrayBuffer = await proxy.arrayBuffer();

                    executionContext.put(
                        CURRENT_REQ,
                        HttpReq.test("/blob")
                            .setMethod("POST")
                            .setBody("hello")
                            .build(),
                    );
                    const blob = await proxy.blob();

                    return { text, bytes, arrayBuffer, blob };
                });

                expect(result.text).toBe("hello");
                expect(new TextDecoder().decode(result.bytes)).toBe("hello");
                expect(
                    new TextDecoder().decode(
                        new Uint8Array(result.arrayBuffer),
                    ),
                ).toBe("hello");
                expect(await result.blob.text()).toBe("hello");
            });
            test("Should delegate form data, fields, and files:", async () => {
                const req = HttpReq.test("/upload")
                    .setMethod("POST")
                    .setFormData({
                        name: "Ada",
                        doc: new TextEncoder().encode("file").buffer,
                    })
                    .build();

                const result = await executionContext.run(async () => {
                    executionContext.put(CURRENT_REQ, req);

                    return {
                        formData: await proxy.formData(),
                        fields: await proxy.fields(),
                        files: await proxy.files(),
                    };
                });

                expect(result.formData["name"]).toBe("Ada");
                expect(result.fields).toStrictEqual({ name: "Ada", doc: [] });
                expect(result.files.getOrFail("doc").size()).toBe(1);
                expect(result.files.getOrFail("name").isEmpty()).toBe(true);
            });
            test("Should async iterate the request body:", async () => {
                const req = HttpReq.test("/stream")
                    .setMethod("POST")
                    .setBody("stream content")
                    .build();

                const collected = await executionContext.run(async () => {
                    executionContext.put(CURRENT_REQ, req);

                    return new TextDecoder().decode(
                        (await resolveStream(
                            proxy as AsyncIterable<Uint8Array>,
                        )) ?? new Uint8Array(0),
                    );
                });

                expect(collected).toBe("stream content");
            });
            test("Should delegate signal, readableStream, and webReq:", () => {
                const req = HttpReq.test("/signal").build();

                const result = executionContext.run(() => {
                    executionContext.put(CURRENT_REQ, req);

                    return {
                        signal: proxy.signal,
                        readableStream: proxy.readableStream,
                        webReq: proxy.webReq,
                        context: proxy.context,
                    };
                });

                expect(result.signal).toBeInstanceOf(AbortSignal);
                expect(result.readableStream).toBeNull();
                expect(result.webReq.url).toBe("https://test.local/signal");
                expect(result.context).toBe(req.context);
            });
            test("Should throw when the IExecutionContext has no request:", () => {
                expect(() => {
                    executionContext.run(() => proxy.method);
                }).toThrow(NotFoundExecutionContextError);
            });
        });

        describe("IContainer -> IExecutionContext proxy", () => {
            let executionContextToken: DiToken<IExecutionContext>;
            let reqToken: DiToken<IHttpReq>;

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
                reqToken = container.registerFactory({
                    label: "proxyHttpReq",
                    deps: {
                        executionContextProxy: executionContextToken,
                    },
                    factory: ({ executionContextProxy }) =>
                        new ProxyHttpReq({
                            get: () =>
                                executionContextProxy.getOrFail(CURRENT_REQ),
                        }),
                });
                await container.init();
            });

            test("Should resolve the current request in each IExecutionContext scope:", () => {
                const first = executionContext.run(() => {
                    executionContext.put(
                        CURRENT_REQ,
                        HttpReq.test("/first")
                            .setMethod("POST")
                            .setParams({ id: "1" })
                            .build(),
                    );
                    const req = container.resolveOrFail(reqToken);
                    return {
                        method: req.method,
                        params: req.params(),
                    };
                });
                const second = executionContext.run(() => {
                    executionContext.put(
                        CURRENT_REQ,
                        HttpReq.test("/second").setMethod("DELETE").build(),
                    );
                    const req = container.resolveOrFail(reqToken);
                    return {
                        method: req.method,
                        params: req.params(),
                    };
                });

                expect(first).toStrictEqual({
                    method: "POST",
                    params: { id: "1" },
                });
                expect(second).toStrictEqual({
                    method: "DELETE",
                    params: {},
                });
            });
            test("Should reuse the same singleton instance across scopes:", () => {
                const first = container.resolveOrFail(reqToken);
                const second = executionContext.run(() => {
                    return container.resolveOrFail(reqToken);
                });

                expect(second).toBe(first);
            });
            test("Should resolve the request lazily when it is first accessed:", () => {
                const req = container.resolveOrFail(reqToken);

                const result = executionContext.run(() => {
                    executionContext.put(
                        CURRENT_REQ,
                        HttpReq.test("/lazy")
                            .addCookie("session", "abc")
                            .build(),
                    );

                    return {
                        url: req.url,
                        cookies: req.cookies(),
                    };
                });

                expect(result).toStrictEqual({
                    url: "https://test.local/lazy",
                    cookies: { session: "abc" },
                });
            });
            test("Should throw when the IExecutionContext has no request:", () => {
                expect(() => {
                    return container.resolveOrFail(reqToken).method;
                }).toThrow(NotFoundExecutionContextError);
            });
        });
    },
);
