/**
 * @module HttpRouter
 */

import { describe, expect, test, vi } from "vitest";
import { z } from "zod";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import { FileSize } from "@/file-size/implementations/_module-exports.js";
import { ValidationFileHttpError } from "@/http-router/contracts/_module-exports.js";
import { HttpReq } from "@/http-router/implementations/derivables/http-router/http-req/_module.js";
import { HttpRes } from "@/http-router/implementations/derivables/http-router/http-res/_module.js";
import {
    HttpRouter,
    defaultHttpRouterAdapter,
} from "@/http-router/implementations/derivables/http-router/http-router/_module.js";
import { encode, resolveStream } from "@/test-utilities/functions/_module.js";
import { ValidationError } from "@/utilities/_module-exports.js";

import type {
    HttpHandlerFn,
    HttpMiddlewareFn,
    WinterTcMiddlewareFn,
} from "@/http-router/contracts/_module-exports.js";

describe(
    "class: HttpReq",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        describe("static method: fromWebReq", () => {
            test("Should create an HttpReq from a Web Request", () => {
                const request = new Request("https://example.com/api/test", {
                    method: "POST",
                });
                const httpReq = HttpReq.fromWebReq(request);
                expect(httpReq.method).toBe("POST");
                expect(httpReq.url).toBe("https://example.com/api/test");
            });
            test("Should include raw params when provided", () => {
                const request = new Request("https://example.com/users/42");
                const httpReq = HttpReq.fromWebReq(request, {
                    internalRawParams: { id: "42" },
                });
                expect(httpReq.params()).toEqual({ id: "42" });
            });
            test("Should return empty params when _rawParams is not provided", () => {
                const request = new Request("https://example.com/test");
                const httpReq = HttpReq.fromWebReq(request);
                expect(httpReq.params()).toEqual({});
            });
        });
        describe("static method: test", () => {
            test("Should create an HttpReq with the provided URL", () => {
                const httpReq = HttpReq.test("/api/users").build();
                expect(httpReq.url).toContain("/api/users");
            });
            test("Should use the default hostname when not provided", () => {
                const httpReq = HttpReq.test("/api/users").build();
                expect(httpReq.url).toContain("https://test.local/api/users");
            });
            test("Should use the provided hostname", () => {
                const httpReq = HttpReq.test("/api/data")
                    .setHostname("https://custom.test")
                    .build();
                expect(httpReq.url).toContain("https://custom.test/api/data");
            });
            test("Should include path params", () => {
                const httpReq = HttpReq.test("/users/:id")
                    .setParams({ id: "42" })
                    .build();
                expect(httpReq.params()).toEqual({ id: "42" });
            });
            test("Should include search params as single values", () => {
                const httpReq = HttpReq.test("/search")
                    .setSearchParams({ q: "hello" })
                    .build();
                expect(httpReq.searchParams()).toEqual({ q: "hello" });
            });
            test("Should include search params as array values", () => {
                const httpReq = HttpReq.test("/search")
                    .setSearchParams({ tags: ["a", "b"] })
                    .build();
                const sp = httpReq.searchParams();
                expect(sp["tags"]).toEqual(["a", "b"]);
            });
            test("Should include headers", () => {
                const httpReq = HttpReq.test("/test")
                    .setHeaders({ "x-custom": "myvalue" })
                    .build();
                expect(httpReq.headers()["x-custom"]).toBe("myvalue");
            });
            test("Should include cookies", () => {
                const httpReq = HttpReq.test("/test")
                    .setCookies({ session: "abc123" })
                    .build();
                expect(httpReq.cookies()).toEqual({ session: "abc123" });
            });
            test("Should handle JSON body", async () => {
                const httpReq = HttpReq.test("/api/data")
                    .setMethod("POST")
                    .setJson({ key: "value" })
                    .build();
                const json = await httpReq.json();
                expect(json).toEqual({ key: "value" });
            });
            test("Should handle URL-encoded body", async () => {
                const httpReq = HttpReq.test("/form")
                    .setMethod("POST")
                    .setFormUrlEncoded({ field1: "val1", field2: "val2" })
                    .build();
                const formData = await httpReq.formData();
                expect(formData["field1"]).toBe("val1");
                expect(formData["field2"]).toBe("val2");
            });
            test("Should handle multipart form data body with fields", () => {
                const httpReq = HttpReq.test("/upload")
                    .setMethod("POST")
                    .setFormData({ description: "my file" })
                    .build();
                expect(httpReq.webReq).toBeInstanceOf(Request);
            });
            test("Should handle multipart form data body with files", () => {
                const buffer = encode("file content").buffer;
                const httpReq = HttpReq.test("/upload")
                    .setMethod("POST")
                    .setFormData({ avatar: buffer })
                    .build();
                expect(httpReq.webReq).toBeInstanceOf(Request);
            });
            test("Should handle multipart form data body with multiple files", () => {
                const buf1 = encode("file1").buffer;
                const buf2 = encode("file2").buffer;
                const httpReq = HttpReq.test("/upload")
                    .setMethod("POST")
                    .setFormData({ docs: [buf1, buf2] })
                    .build();
                expect(httpReq.webReq).toBeInstanceOf(Request);
            });
            test("Should build a multipart form data body that can be read back", async () => {
                const httpReq = HttpReq.test("/upload")
                    .setMethod("POST")
                    .setFormData({ name: "Ada" })
                    .build();

                expect(httpReq.webReq.headers.get("content-type")).toMatch(
                    /^multipart\/form-data; boundary=/,
                );
                expect(await httpReq.fields()).toEqual({ name: "Ada" });
            });
            test("Should handle custom body", () => {
                const httpReq = HttpReq.test("/custom")
                    .setMethod("POST")
                    .setBody("raw data")
                    .build();
                expect(httpReq.webReq).toBeInstanceOf(Request);
            });
            test("Should use POST method when a body is provided", () => {
                const httpReq = HttpReq.test("/test")
                    .setMethod("POST")
                    .setJson({})
                    .build();
                expect(httpReq.method).toBe("POST");
            });
            test("Should preserve the context when the web request is dispatched through a router", async () => {
                const token = contextToken<string>("USER");
                const httpReq = HttpReq.test("/users/1")
                    .updateContext((context) => {
                        context.add(token, "Ada");
                        return context;
                    })
                    .build();

                const handler = vi.fn<HttpHandlerFn>(() => HttpRes.text("ok"));
                const router = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                router.endpoint({
                    url: "/users/:id",
                    method: ["GET"],
                    handler,
                });

                await router.fetch(httpReq.webReq);

                expect(handler).toHaveBeenCalledTimes(1);
                const { req } = handler.mock.calls[0]?.[0] ?? {};
                expect(req?.context.get(token)).toBe("Ada");
                expect(req?.context).not.toBe(httpReq.context);
            });
            test("Should preserve the context for a middleware that runs before the endpoint", async () => {
                const token = contextToken<string>("USER");
                const httpReq = HttpReq.test("/users/1")
                    .updateContext((context) => {
                        context.add(token, "Ada");
                        return context;
                    })
                    .build();

                const middleware = vi.fn<HttpMiddlewareFn>(async ({ next }) => {
                    return await next();
                });
                const router = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                router.use(middleware);
                router.endpoint({
                    url: "/users/:id",
                    method: ["GET"],
                    handler: () => HttpRes.text("ok"),
                });

                await router.fetch(httpReq.webReq);

                expect(middleware).toHaveBeenCalledTimes(1);
                const { req } = middleware.mock.calls[0]?.[0] ?? {};
                expect(req?.context.get(token)).toBe("Ada");
                expect(req?.context).not.toBe(httpReq.context);
            });
            test("Should forward the context to a middleware when a Winter TC middleware wraps the request", async () => {
                const token = contextToken<string>("USER");
                const httpReq = HttpReq.test("/users/1")
                    .updateContext((context) => {
                        context.add(token, "Ada");
                        return context;
                    })
                    .build();

                const wrapRequest: WinterTcMiddlewareFn = async (
                    incoming,
                    next,
                ) => {
                    return await next(new Request(incoming));
                };
                const middleware = vi.fn<HttpMiddlewareFn>(async ({ next }) => {
                    return await next();
                });
                const router = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                    middlewares: wrapRequest,
                });
                router.use(middleware);
                router.endpoint({
                    url: "/users/:id",
                    method: ["GET"],
                    handler: () => HttpRes.text("ok"),
                });

                await router.fetch(httpReq.webReq);

                expect(middleware).toHaveBeenCalledTimes(1);
                const { req } = middleware.mock.calls[0]?.[0] ?? {};
                expect(req?.context.get(token)).toBe("Ada");
            });
            test("Should forward the context to the handler when a Winter TC middleware wraps the request", async () => {
                const token = contextToken<string>("USER");
                const httpReq = HttpReq.test("/users/1")
                    .updateContext((context) => {
                        context.add(token, "Ada");
                        return context;
                    })
                    .build();

                const wrapRequest: WinterTcMiddlewareFn = async (
                    incoming,
                    next,
                ) => {
                    return await next(new Request(incoming));
                };
                const handler = vi.fn<HttpHandlerFn>(() => HttpRes.text("ok"));
                const router = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                    middlewares: wrapRequest,
                });
                router.endpoint({
                    url: "/users/:id",
                    method: ["GET"],
                    handler,
                });

                await router.fetch(httpReq.webReq);

                expect(handler).toHaveBeenCalledTimes(1);
                const { req } = handler.mock.calls[0]?.[0] ?? {};
                expect(req?.context.get(token)).toBe("Ada");
            });
            test("Should preserve the context for a middleware when a Winter TC middleware wraps the request", async () => {
                const token = contextToken<string>("USER");
                const httpReq = HttpReq.test("/users/1")
                    .updateContext((context) => {
                        context.add(token, "Ada");
                        return context;
                    })
                    .build();

                const wrapRequest: WinterTcMiddlewareFn = async (
                    incoming,
                    next,
                ) => {
                    return await next(
                        new Request(incoming.url, {
                            method: incoming.method,
                            body: incoming.body,
                        }),
                    );
                };
                const middleware = vi.fn<HttpMiddlewareFn>(async ({ next }) => {
                    return await next();
                });
                const router = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                    middlewares: wrapRequest,
                });
                router.use(middleware);
                router.endpoint({
                    url: "/users/:id",
                    method: ["GET"],
                    handler: () => HttpRes.text("ok"),
                });

                await router.fetch(httpReq.webReq);

                expect(middleware).toHaveBeenCalledTimes(1);
                const { req } = middleware.mock.calls[0]?.[0] ?? {};
                expect(req?.context.get(token)).toBe("Ada");
            });
            test("Should preserve the context for the handler when a Winter TC middleware wraps the request", async () => {
                const token = contextToken<string>("USER");
                const httpReq = HttpReq.test("/users/1")
                    .updateContext((context) => {
                        context.add(token, "Ada");
                        return context;
                    })
                    .build();

                const wrapRequest: WinterTcMiddlewareFn = async (
                    incoming,
                    next,
                ) => {
                    return await next(
                        new Request(incoming.url, {
                            method: incoming.method,
                            body: incoming.body,
                        }),
                    );
                };
                const handler = vi.fn<HttpHandlerFn>(() => HttpRes.text("ok"));
                const router = new HttpRouter({
                    router: defaultHttpRouterAdapter(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                    middlewares: wrapRequest,
                });
                router.endpoint({
                    url: "/users/:id",
                    method: ["GET"],
                    handler,
                });

                await router.fetch(httpReq.webReq);

                expect(handler).toHaveBeenCalledTimes(1);
                const { req } = handler.mock.calls[0]?.[0] ?? {};
                expect(req?.context.get(token)).toBe("Ada");
            });
        });
        describe("property: method", () => {
            test("Should return the HTTP method", () => {
                const request = new Request("https://example.com/test", {
                    method: "DELETE",
                });
                const httpReq = HttpReq.fromWebReq(request);
                expect(httpReq.method).toBe("DELETE");
            });
        });
        describe("property: url", () => {
            test("Should return the full request URL", () => {
                const request = new Request("https://example.com/path?query=1");
                const httpReq = HttpReq.fromWebReq(request);
                expect(httpReq.url).toBe("https://example.com/path?query=1");
            });
        });
        describe("property: signal", () => {
            test("Should return the request's AbortSignal", () => {
                const controller = new AbortController();
                const request = new Request("https://example.com/test", {
                    signal: controller.signal,
                });
                const httpReq = HttpReq.fromWebReq(request);
                expect(httpReq.signal).toBeInstanceOf(AbortSignal);
                expect(httpReq.signal.aborted).toBe(false);
            });
        });
        describe("property: webReq", () => {
            test("Should return the underlying Request object", () => {
                const request = new Request("https://example.com/test");
                const httpReq = HttpReq.fromWebReq(request);
                expect(httpReq.webReq).toBe(request);
            });
        });
        describe("property: readableStream", () => {
            test("Should return null for GET requests with no body", () => {
                const request = new Request("https://example.com/test");
                const httpReq = HttpReq.fromWebReq(request);
                expect(httpReq.readableStream).toBeNull();
            });
            test("Should return a ReadableStream for requests with a body", () => {
                const request = new Request("https://example.com/test", {
                    method: "POST",
                    body: "data",
                });
                const httpReq = HttpReq.fromWebReq(request);
                expect(httpReq.readableStream).toBeInstanceOf(ReadableStream);
            });
        });
        describe("method: json", () => {
            test("Should delegate to request.json()", async () => {
                const request = new Request("https://example.com/api", {
                    method: "POST",
                    body: JSON.stringify({ a: 1 }),
                });
                const jsonSpy = vi.spyOn(request, "json");
                const httpReq = HttpReq.fromWebReq(request);

                const json = await httpReq.json();

                expect(jsonSpy).toHaveBeenCalledTimes(1);
                expect(json).toEqual({ a: 1 });
            });
            test("Should validate the JSON body against a schema", async () => {
                const request = new Request("https://example.com/api", {
                    method: "POST",
                    body: JSON.stringify({ key: "value" }),
                });
                const httpReq = HttpReq.fromWebReq(request);
                const json = await httpReq.json(z.object({ key: z.string() }));
                expect(json).toEqual({ key: "value" });
            });
            test("Should throw ValidationError when validation fails", async () => {
                const request = new Request("https://example.com/api", {
                    method: "POST",
                    body: JSON.stringify({ key: "value" }),
                });
                const httpReq = HttpReq.fromWebReq(request);
                const result = httpReq.json(
                    z.object({ key: z.string().min(10) }),
                );
                await expect(result).rejects.toThrow(ValidationError);
            });
            test("Should reuse the parsed JSON when called multiple times", async () => {
                const request = new Request("https://example.com/api", {
                    method: "POST",
                    body: JSON.stringify({ a: 1 }),
                });
                const jsonSpy = vi.spyOn(request, "json");
                const httpReq = HttpReq.fromWebReq(request);

                const first = await httpReq.json();
                const second = await httpReq.json();

                expect(jsonSpy).toHaveBeenCalledTimes(1);
                expect(first).toEqual({ a: 1 });
                expect(second).toEqual({ a: 1 });
            });
            test("Should reuse the parsed JSON when validating multiple times", async () => {
                const request = new Request("https://example.com/api", {
                    method: "POST",
                    body: JSON.stringify({ key: "value" }),
                });
                const jsonSpy = vi.spyOn(request, "json");
                const httpReq = HttpReq.fromWebReq(request);

                const first = await httpReq.json(z.object({ key: z.string() }));
                const second = await httpReq.json(
                    z.object({ key: z.string() }),
                );

                expect(jsonSpy).toHaveBeenCalledTimes(1);
                expect(first).toEqual({ key: "value" });
                expect(second).toEqual({ key: "value" });
            });
        });
        describe("method: formData", () => {
            test("Should return string fields from URL-encoded form data", async () => {
                const formData = new URLSearchParams({ name: "John" });
                const request = new Request("https://example.com/form", {
                    method: "POST",
                    body: String(formData),
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded",
                    },
                });
                const httpReq = HttpReq.fromWebReq(request);
                const data = await httpReq.formData();
                expect(data["name"]).toBe("John");
            });
            test("Should return an empty object when there is no form data", async () => {
                const request = new Request("https://example.com/form", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded",
                    },
                });
                const httpReq = HttpReq.fromWebReq(request);
                const data = await httpReq.formData();
                expect(Object.keys(data)).toHaveLength(0);
            });
        });
        describe("method: fields", () => {
            test("Should validate form fields against a schema", async () => {
                const formData = new URLSearchParams({ name: "John" });
                const request = new Request("https://example.com/form", {
                    method: "POST",
                    body: String(formData),
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded",
                    },
                });
                const httpReq = HttpReq.fromWebReq(request);
                const fields = await httpReq.fields(
                    z.object({ name: z.string() }),
                );
                expect(fields).toEqual({ name: "John" });
            });
            test("Should throw ValidationError when validation fails", async () => {
                const formData = new URLSearchParams({ name: "John" });
                const request = new Request("https://example.com/form", {
                    method: "POST",
                    body: String(formData),
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded",
                    },
                });
                const httpReq = HttpReq.fromWebReq(request);
                const result = httpReq.fields(
                    z.object({ name: z.string().min(10) }),
                );
                await expect(result).rejects.toThrow(ValidationError);
            });
        });
        describe("method: files", () => {
            test("Should pass when the file content type matches", async () => {
                const formData = new FormData();
                formData.set(
                    "avatar",
                    new File([encode("file content")], "avatar.png", {
                        type: "image/png",
                    }),
                );

                const httpReq = HttpReq.fromWebReq(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        body: formData,
                    }),
                );
                const files = await httpReq.files({
                    avatar: { contentType: "image/png" },
                });
                expect(files.getOrFail("avatar").size()).toBe(1);
            });
            test("Should throw when the file content type does not match", async () => {
                const formData = new FormData();
                formData.set(
                    "avatar",
                    new File([encode("file content")], "avatar.png", {
                        type: "image/png",
                    }),
                );

                const httpReq = HttpReq.fromWebReq(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        body: formData,
                    }),
                );
                await expect(
                    httpReq.files({
                        avatar: { contentType: "application/pdf" },
                    }),
                ).rejects.toThrow(ValidationFileHttpError);
                await expect(
                    httpReq.files({
                        avatar: { contentType: "application/pdf" },
                    }),
                ).rejects.toThrow(
                    expect.objectContaining({
                        results: { avatar: expect.any(String) as string },
                    }),
                );
            });
            test("Should pass when the file size is within the limit", async () => {
                const formData = new FormData();
                formData.set(
                    "avatar",
                    new File([encode("file content")], "avatar.png", {
                        type: "image/png",
                    }),
                );

                const httpReq = HttpReq.fromWebReq(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        body: formData,
                    }),
                );
                const files = await httpReq.files({
                    avatar: { maxFileSize: FileSize.fromBytes(100) },
                });
                expect(files.getOrFail("avatar").size()).toBe(1);
            });
            test("Should throw when the file size exceeds the limit", async () => {
                const formData = new FormData();
                formData.set(
                    "avatar",
                    new File([encode("file content")], "avatar.png", {
                        type: "image/png",
                    }),
                );

                const httpReq = HttpReq.fromWebReq(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        body: formData,
                    }),
                );
                await expect(
                    httpReq.files({
                        avatar: { maxFileSize: FileSize.fromBytes(1) },
                    }),
                ).rejects.toThrow(ValidationFileHttpError);
                await expect(
                    httpReq.files({
                        avatar: { maxFileSize: FileSize.fromBytes(1) },
                    }),
                ).rejects.toThrow(
                    expect.objectContaining({
                        results: { avatar: expect.any(String) as string },
                    }),
                );
            });
            test("Should pass when the file name matches the pattern", async () => {
                const formData = new FormData();
                formData.set(
                    "avatar",
                    new File([encode("file content")], "photo.png", {
                        type: "image/png",
                    }),
                );

                const httpReq = HttpReq.fromWebReq(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        body: formData,
                    }),
                );
                const files = await httpReq.files({
                    avatar: { name: /\.png$/ },
                });
                expect(files.getOrFail("avatar").size()).toBe(1);
            });
            test("Should throw when the file name does not match the pattern", async () => {
                const formData = new FormData();
                formData.set(
                    "avatar",
                    new File([encode("file content")], "photo.png", {
                        type: "image/png",
                    }),
                );

                const httpReq = HttpReq.fromWebReq(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        body: formData,
                    }),
                );
                await expect(
                    httpReq.files({ avatar: { name: /\.jpg$/ } }),
                ).rejects.toThrow(ValidationFileHttpError);
                await expect(
                    httpReq.files({ avatar: { name: /\.jpg$/ } }),
                ).rejects.toThrow(
                    expect.objectContaining({
                        results: { avatar: expect.any(String) as string },
                    }),
                );
            });
            test("Should pass when the minimum number of files is met", async () => {
                const formData = new FormData();
                formData.append(
                    "avatar",
                    new File([encode("file content")], "a.png", {
                        type: "image/png",
                    }),
                );
                formData.append(
                    "avatar",
                    new File([encode("file content")], "b.png", {
                        type: "image/png",
                    }),
                );

                const httpReq = HttpReq.fromWebReq(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        body: formData,
                    }),
                );
                const files = await httpReq.files({
                    avatar: { min: 2, max: 2 },
                });
                expect(files.getOrFail("avatar").size()).toBe(2);
            });
            test("Should throw when fewer files than the minimum are uploaded", async () => {
                const formData = new FormData();
                formData.set(
                    "avatar",
                    new File([encode("file content")], "avatar.png", {
                        type: "image/png",
                    }),
                );

                const httpReq = HttpReq.fromWebReq(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        body: formData,
                    }),
                );
                await expect(
                    httpReq.files({ avatar: { min: 2 } }),
                ).rejects.toThrow(ValidationFileHttpError);
                await expect(
                    httpReq.files({ avatar: { min: 2 } }),
                ).rejects.toThrow(
                    expect.objectContaining({
                        results: { avatar: expect.any(String) as string },
                    }),
                );
            });
            test("Should pass when the maximum number of files is not exceeded", async () => {
                const formData = new FormData();
                formData.set(
                    "avatar",
                    new File([encode("file content")], "avatar.png", {
                        type: "image/png",
                    }),
                );

                const httpReq = HttpReq.fromWebReq(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        body: formData,
                    }),
                );
                const files = await httpReq.files({ avatar: { max: 1 } });
                expect(files.getOrFail("avatar").size()).toBe(1);
            });
            test("Should throw when more files than the maximum are uploaded", async () => {
                const formData = new FormData();
                formData.append(
                    "avatar",
                    new File([encode("file content")], "a.png", {
                        type: "image/png",
                    }),
                );
                formData.append(
                    "avatar",
                    new File([encode("file content")], "b.png", {
                        type: "image/png",
                    }),
                );

                const httpReq = HttpReq.fromWebReq(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        body: formData,
                    }),
                );
                await expect(
                    httpReq.files({ avatar: { max: 1 } }),
                ).rejects.toThrow(ValidationFileHttpError);
                await expect(
                    httpReq.files({ avatar: { max: 1 } }),
                ).rejects.toThrow(
                    expect.objectContaining({
                        results: { avatar: expect.any(String) as string },
                    }),
                );
            });
            test("Should allow an optional file field to be absent", async () => {
                const formData = new FormData();
                formData.set("description", "no files");
                const request = new Request("https://example.com/upload", {
                    method: "POST",
                    body: formData,
                });
                const httpReq = HttpReq.fromWebReq(request);
                const files = await httpReq.files({
                    avatar: { optional: true },
                });
                expect(files.get("avatar")).toBeNull();
            });
            test("Should pass when a required file is present", async () => {
                const formData = new FormData();
                formData.set(
                    "avatar",
                    new File([encode("file content")], "avatar.png", {
                        type: "image/png",
                    }),
                );

                const httpReq = HttpReq.fromWebReq(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        body: formData,
                    }),
                );
                const files = await httpReq.files({
                    avatar: { optional: false },
                });
                expect(files.getOrFail("avatar").size()).toBe(1);
            });
            test("Should pass when a dynamic definition returns null", async () => {
                const formData = new FormData();
                formData.set(
                    "avatar",
                    new File([encode("file content")], "avatar.png", {
                        type: "image/png",
                    }),
                );

                const httpReq = HttpReq.fromWebReq(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        body: formData,
                    }),
                );
                const files = await httpReq.files({
                    avatar: () => null,
                });
                expect(files.getOrFail("avatar").size()).toBe(1);
            });
            test("Should throw when a dynamic definition returns a message", async () => {
                const formData = new FormData();
                formData.set(
                    "avatar",
                    new File([encode("file content")], "avatar.png", {
                        type: "image/png",
                    }),
                );

                const httpReq = HttpReq.fromWebReq(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        body: formData,
                    }),
                );
                await expect(
                    httpReq.files({ avatar: () => "Invalid file" }),
                ).rejects.toThrow(ValidationFileHttpError);
                await expect(
                    httpReq.files({ avatar: () => "Invalid file" }),
                ).rejects.toThrow(
                    expect.objectContaining({
                        results: { avatar: expect.any(String) as string },
                    }),
                );
            });
            test("Should validate multiple fields with static and dynamic definitions", async () => {
                const formData = new FormData();
                formData.set(
                    "avatar",
                    new File([encode("file content")], "avatar.png", {
                        type: "image/png",
                    }),
                );
                formData.set(
                    "docs",
                    new File([encode("file content")], "doc.pdf", {
                        type: "application/pdf",
                    }),
                );

                const httpReq = HttpReq.fromWebReq(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        body: formData,
                    }),
                );
                const files = await httpReq.files({
                    avatar: { name: /\.png$/ },
                    docs: (collection) =>
                        collection?.size() === 1 ? null : "Expected one file",
                });
                expect(files.getOrFail("avatar").size()).toBe(1);
                expect(files.getOrFail("docs").size()).toBe(1);
            });
            test("Should pass through a field with an undefined definition", async () => {
                const formData = new FormData();
                formData.set(
                    "avatar",
                    new File([encode("file content")], "avatar.png", {
                        type: "image/png",
                    }),
                );

                const httpReq = HttpReq.fromWebReq(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        body: formData,
                    }),
                );
                const files = await httpReq.files({ avatar: undefined });
                expect(files.getOrFail("avatar").size()).toBe(1);
            });
        });
        describe("method: params", () => {
            test("Should return the raw path parameters", () => {
                const request = new Request("https://example.com/users/42");
                const httpReq = HttpReq.fromWebReq(request, {
                    internalRawParams: { id: "42" },
                });
                expect(httpReq.params()).toEqual({ id: "42" });
            });
            test("Should return an empty object when no params were provided", () => {
                const request = new Request("https://example.com/test");
                const httpReq = HttpReq.fromWebReq(request);
                expect(httpReq.params()).toEqual({});
            });
            test("Should validate params against a schema", () => {
                const request = new Request("https://example.com/users/42");
                const httpReq = HttpReq.fromWebReq(request, {
                    internalRawParams: { id: "42" },
                });
                const params = httpReq.params(z.object({ id: z.string() }));
                expect(params).toEqual({ id: "42" });
            });
            test("Should throw ValidationError when validation fails", () => {
                const request = new Request("https://example.com/users/42");
                const httpReq = HttpReq.fromWebReq(request, {
                    internalRawParams: { id: "42" },
                });
                expect(() =>
                    httpReq.params(z.object({ id: z.string().min(5) })),
                ).toThrow(ValidationError);
            });
        });
        describe("method: searchParams", () => {
            test("Should parse query parameters from the URL", () => {
                const request = new Request(
                    "https://example.com/search?q=hello&page=1",
                );
                const httpReq = HttpReq.fromWebReq(request);
                const sp = httpReq.searchParams();
                expect(sp["q"]).toBe("hello");
                expect(sp["page"]).toBe("1");
            });
            test("Should return array for repeated query parameters", () => {
                const request = new Request(
                    "https://example.com/search?tag=a&tag=b",
                );
                const httpReq = HttpReq.fromWebReq(request);
                const sp = httpReq.searchParams();
                expect(Array.isArray(sp["tag"])).toBe(true);
                expect(sp["tag"]).toEqual(["a", "b"]);
            });
            test("Should return an empty object when there are no query parameters", () => {
                const request = new Request("https://example.com/test");
                const httpReq = HttpReq.fromWebReq(request);
                expect(httpReq.searchParams()).toEqual({});
            });
            test("Should validate query parameters against a schema", () => {
                const request = new Request(
                    "https://example.com/search?q=hello",
                );
                const httpReq = HttpReq.fromWebReq(request);
                const params = httpReq.searchParams(
                    z.object({ q: z.string() }),
                );
                expect(params).toEqual({ q: "hello" });
            });
            test("Should throw ValidationError when validation fails", () => {
                const request = new Request(
                    "https://example.com/search?q=hello",
                );
                const httpReq = HttpReq.fromWebReq(request);
                expect(() =>
                    httpReq.searchParams(z.object({ q: z.string().min(10) })),
                ).toThrow(ValidationError);
            });
        });
        describe("method: headers", () => {
            test("Should return all request headers", () => {
                const request = new Request("https://example.com/test", {
                    headers: { "x-custom": "myvalue" },
                });
                const httpReq = HttpReq.fromWebReq(request);
                const headers = httpReq.headers();
                expect(headers["x-custom"]).toBe("myvalue");
            });
            test("Should validate headers against a schema", () => {
                const request = new Request("https://example.com/test", {
                    headers: { "x-custom": "myvalue" },
                });
                const httpReq = HttpReq.fromWebReq(request);
                const headers = httpReq.headers(
                    z.object({ "x-custom": z.string() }),
                );
                expect(headers).toEqual({ "x-custom": "myvalue" });
            });
            test("Should throw ValidationError when validation fails", () => {
                const request = new Request("https://example.com/test", {
                    headers: { "x-custom": "myvalue" },
                });
                const httpReq = HttpReq.fromWebReq(request);
                expect(() =>
                    httpReq.headers(
                        z.object({ "x-custom": z.string().min(10) }),
                    ),
                ).toThrow(ValidationError);
            });
        });
        describe("method: cookies", () => {
            test("Should parse cookies from the Cookie header", () => {
                const request = new Request("https://example.com/test", {
                    headers: { Cookie: "session=abc123; theme=dark" },
                });
                const httpReq = HttpReq.fromWebReq(request);
                expect(httpReq.cookies()).toEqual({
                    session: "abc123",
                    theme: "dark",
                });
            });
            test("Should return an empty object when there is no Cookie header", () => {
                const request = new Request("https://example.com/test");
                const httpReq = HttpReq.fromWebReq(request);
                expect(httpReq.cookies()).toEqual({});
            });
            test("Should validate cookies against a schema", () => {
                const request = new Request("https://example.com/test", {
                    headers: { Cookie: "session=abc123" },
                });
                const httpReq = HttpReq.fromWebReq(request);
                const cookies = httpReq.cookies(
                    z.object({ session: z.string() }),
                );
                expect(cookies).toEqual({ session: "abc123" });
            });
            test("Should throw ValidationError when validation fails", () => {
                const request = new Request("https://example.com/test", {
                    headers: { Cookie: "session=abc123" },
                });
                const httpReq = HttpReq.fromWebReq(request);
                expect(() =>
                    httpReq.cookies(z.object({ session: z.string().min(10) })),
                ).toThrow(ValidationError);
            });
        });
        describe("method: text", () => {
            test("Should delegate to request.text()", async () => {
                const request = new Request("https://example.com/test", {
                    method: "POST",
                    body: "hello world",
                });
                const textSpy = vi.spyOn(request, "text");
                const httpReq = HttpReq.fromWebReq(request);

                const result = await httpReq.text();

                expect(textSpy).toHaveBeenCalledTimes(1);
                expect(result).toBe("hello world");
            });
            test("Should reuse the text when called multiple times", async () => {
                const request = new Request("https://example.com/test", {
                    method: "POST",
                    body: "hello world",
                });
                const textSpy = vi.spyOn(request, "text");
                const httpReq = HttpReq.fromWebReq(request);

                const first = await httpReq.text();
                const second = await httpReq.text();

                expect(textSpy).toHaveBeenCalledTimes(1);
                expect(first).toBe("hello world");
                expect(second).toBe("hello world");
            });
        });
        describe("method: bytes", () => {
            test("Should delegate to request.bytes()", async () => {
                const request = new Request("https://example.com/test", {
                    method: "POST",
                    body: "data",
                });
                const bytesSpy = vi.spyOn(request, "bytes");
                const httpReq = HttpReq.fromWebReq(request);

                const bytes = await httpReq.bytes();

                expect(bytesSpy).toHaveBeenCalledTimes(1);
                expect(bytes).toBeInstanceOf(Uint8Array);
            });
            test("Should reuse the bytes when called multiple times", async () => {
                const request = new Request("https://example.com/test", {
                    method: "POST",
                    body: "data",
                });
                const bytesSpy = vi.spyOn(request, "bytes");
                const httpReq = HttpReq.fromWebReq(request);

                const first = await httpReq.bytes();
                const second = await httpReq.bytes();

                expect(bytesSpy).toHaveBeenCalledTimes(1);
                expect(second).toBe(first);
            });
        });
        describe("method: arrayBuffer", () => {
            test("Should delegate to request.arrayBuffer()", async () => {
                const request = new Request("https://example.com/test", {
                    method: "POST",
                    body: "data",
                });
                const abSpy = vi.spyOn(request, "arrayBuffer");
                const httpReq = HttpReq.fromWebReq(request);

                const buffer = await httpReq.arrayBuffer();

                expect(abSpy).toHaveBeenCalledTimes(1);
                expect(buffer).toBeInstanceOf(ArrayBuffer);
            });
            test("Should reuse the array buffer when called multiple times", async () => {
                const request = new Request("https://example.com/test", {
                    method: "POST",
                    body: "data",
                });
                const abSpy = vi.spyOn(request, "arrayBuffer");
                const httpReq = HttpReq.fromWebReq(request);

                const first = await httpReq.arrayBuffer();
                const second = await httpReq.arrayBuffer();

                expect(abSpy).toHaveBeenCalledTimes(1);
                expect(second).toBe(first);
            });
        });
        describe("method: blob", () => {
            test("Should delegate to request.blob()", async () => {
                const request = new Request("https://example.com/test", {
                    method: "POST",
                    body: "blob data",
                });
                const blobSpy = vi.spyOn(request, "blob");
                const httpReq = HttpReq.fromWebReq(request);

                const blob = await httpReq.blob();

                expect(blobSpy).toHaveBeenCalledTimes(1);
                expect(blob).toBeInstanceOf(Blob);
            });
            test("Should reuse the blob when called multiple times", async () => {
                const request = new Request("https://example.com/test", {
                    method: "POST",
                    body: "blob data",
                });
                const blobSpy = vi.spyOn(request, "blob");
                const httpReq = HttpReq.fromWebReq(request);

                const first = await httpReq.blob();
                const second = await httpReq.blob();

                expect(blobSpy).toHaveBeenCalledTimes(1);
                expect(second).toBe(first);
            });
        });
        describe("Symbol.asyncIterator", () => {
            test("Should be iterable as an async iterable when body exists", async () => {
                const request = new Request("https://example.com/test", {
                    method: "POST",
                    body: "stream content",
                });
                const httpReq = HttpReq.fromWebReq(request);

                const collected = new TextDecoder().decode(
                    (await resolveStream(
                        httpReq as AsyncIterable<Uint8Array>,
                    )) ?? new Uint8Array(0),
                );
                expect(collected).toBe("stream content");
            });
        });
    },
);
