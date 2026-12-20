/**
 * @module HttpRouter
 */

import { MultipartParseError } from "@remix-run/multipart-parser/future";
import { beforeEach, describe, expect, test } from "vitest";

import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import { FileSize } from "@/file-size/implementations/_module-exports.js";
import { MemoryFileStorageAdapter } from "@/file-storage/implementations/adapters/memory-file-storage-adapter/_module-exports.js";
import { MultipartParsingHttpError } from "@/http-router/contracts/_module-exports.js";
import { ToTempFileStorageAdapter } from "@/http-router/implementations/adapters/to-temp-file-storage-adapter/_module-exports.js";
import { HttpRes } from "@/http-router/implementations/derivables/http-router/http-res/_module.js";
import {
    HttpRouter,
    defaultHttpRouterAdapter,
} from "@/http-router/implementations/derivables/http-router/http-router/_module.js";
import { ParsedMultipartFormData } from "@/http-router/implementations/middlewares/with-temp-file-storage/parsed-multipart-form-data.js";
import { ParsedMultipartRequest } from "@/http-router/implementations/middlewares/with-temp-file-storage/parsed-multipart-request.js";
import { withTempFileStorage } from "@/http-router/implementations/middlewares/with-temp-file-storage/with-temp-file-storage.js";

import type { MemoryFile } from "@/file-storage/implementations/adapters/memory-file-storage-adapter/_module-exports.js";
import type { IHttpFile } from "@/http-router/contracts/_module-exports.js";

describe(
    "function: withTempFileStorage",
    { tags: ["Memory", "Middlewares", "Implementations", "HttpRouter"] },
    () => {
        let map: Map<string, MemoryFile>;
        let router: HttpRouter;

        beforeEach(() => {
            map = new Map();
            let nextId = 0;
            router = new HttpRouter({
                router: defaultHttpRouterAdapter(),
                executionContext: new ExecutionContext({
                    adapter: new AlsExecutionContextAdapter(),
                }),
                middlewares: withTempFileStorage({
                    adapter: new ToTempFileStorageAdapter(
                        new MemoryFileStorageAdapter(map),
                    ),
                    createFileId: () => {
                        nextId += 1;
                        return `file-${String(nextId)}`;
                    },
                }),
            });
        });

        test("Should expose text fields through req.fields()", async () => {
            router.endpoint({
                url: "/upload",
                method: ["POST"],
                handler: async ({ req }) => HttpRes.json(await req.fields()),
            });

            const formData = new FormData();
            formData.append("first", "1");
            formData.append("second", "2");
            const request = new Request("https://example.com/upload", {
                method: "POST",
                body: formData,
            });

            const response = await router.fetch(request);

            expect(response.status).toBe(200);
            await expect(response.json()).resolves.toEqual({
                first: "1",
                second: "2",
            });
            expect(map.size).toBe(0);
        });

        test("Should expose duplicate text fields as arrays", async () => {
            router.endpoint({
                url: "/upload",
                method: ["POST"],
                handler: async ({ req }) => HttpRes.json(await req.fields()),
            });

            const formData = new FormData();
            formData.append("tag", "a");
            formData.append("tag", "b");
            const request = new Request("https://example.com/upload", {
                method: "POST",
                body: formData,
            });

            const response = await router.fetch(request);

            expect(response.status).toBe(200);
            await expect(response.json()).resolves.toEqual({ tag: ["a", "b"] });
        });

        test("Should hand a ParsedMultipartRequest with parsed form data to the handler", async () => {
            router.endpoint({
                url: "/upload",
                method: ["POST"],
                handler: async ({ req }) => {
                    // eslint-disable-next-line @typescript-eslint/no-deprecated -- the middleware replaces the multipart body parser
                    const formData = await req.webReq.formData();
                    return HttpRes.json({
                        isParsedRequest:
                            req.webReq instanceof ParsedMultipartRequest,
                        isRequest: req.webReq instanceof Request,
                        isParsedFormData:
                            formData instanceof ParsedMultipartFormData,
                        isFormData: formData instanceof FormData,
                        entries: [...formData.entries()],
                    });
                },
            });

            const formData = new FormData();
            formData.append("first", "1");
            formData.append("second", "2");
            const request = new Request("https://example.com/upload", {
                method: "POST",
                body: formData,
            });

            const response = await router.fetch(request);

            expect(response.status).toBe(200);
            await expect(response.json()).resolves.toEqual({
                isParsedRequest: true,
                isRequest: true,
                isParsedFormData: true,
                isFormData: true,
                entries: [
                    ["first", "1"],
                    ["second", "2"],
                ],
            });
        });

        test("Should store an uploaded file and expose it through req.files()", async () => {
            router.endpoint({
                url: "/upload",
                method: ["POST"],
                handler: async ({ req }) => {
                    const file = (await req.files())
                        .get("upload")
                        ?.firstOrFail();
                    return HttpRes.json({
                        contentType: file?.contentType,
                        text: await file?.asText(),
                    });
                },
            });

            const formData = new FormData();
            formData.append(
                "upload",
                new File(["hello"], "hello.txt", {
                    type: "text/plain",
                }),
            );
            const request = new Request("https://example.com/upload", {
                method: "POST",
                body: formData,
            });

            const response = await router.fetch(request);

            expect(response.status).toBe(200);
            await expect(response.json()).resolves.toEqual({
                contentType: "text/plain",
                text: "hello",
            });
            expect([...map.keys()]).toEqual(["file-1_upload_hello.txt"]);
            expect(
                map.get("file-1_upload_hello.txt")?.metadata.contentType,
            ).toBe("text/plain");
        });

        test("Should collect multiple files under the same field as an array", async () => {
            router.endpoint({
                url: "/upload",
                method: ["POST"],
                handler: async ({ req }) => {
                    const formData = await req.formData();
                    const docs = formData["docs"] as Array<IHttpFile>;
                    return HttpRes.json(
                        await Promise.all(docs.map((doc) => doc.asText())),
                    );
                },
            });

            const formData = new FormData();
            formData.append(
                "docs",
                new File(["a"], "a.txt", { type: "text/plain" }),
            );
            formData.append(
                "docs",
                new File(["b"], "b.txt", { type: "text/plain" }),
            );
            const request = new Request("https://example.com/upload", {
                method: "POST",
                body: formData,
            });

            const response = await router.fetch(request);

            expect(response.status).toBe(200);
            await expect(response.json()).resolves.toEqual(["a", "b"]);
            expect([...map.keys()]).toEqual([
                "file-1_docs_a.txt",
                "file-2_docs_b.txt",
            ]);
        });

        test("Should convert multipartSettings FileSize values into parser byte limits", async () => {
            const limitedRouter = new HttpRouter({
                router: defaultHttpRouterAdapter(),
                executionContext: new ExecutionContext({
                    adapter: new AlsExecutionContextAdapter(),
                }),
                middlewares: withTempFileStorage({
                    adapter: new ToTempFileStorageAdapter(
                        new MemoryFileStorageAdapter(map),
                    ),
                    multipartSettings: { maxFileSize: FileSize.fromBytes(4) },
                }),
            });
            limitedRouter.endpoint({
                url: "/upload",
                method: ["POST"],
                handler: () => HttpRes.text("stored"),
            });

            const formData = new FormData();
            formData.append(
                "upload",
                new File(["hello"], "hello.txt", {
                    type: "text/plain",
                }),
            );
            const request = new Request("https://example.com/upload", {
                method: "POST",
                body: formData,
            });

            const response = await limitedRouter.fetch(request);

            expect(response.status).toBe(500);
            expect(map.size).toBe(0);
        });

        test("Should pass maxParts to the parser", async () => {
            const limitedRouter = new HttpRouter({
                router: defaultHttpRouterAdapter(),
                executionContext: new ExecutionContext({
                    adapter: new AlsExecutionContextAdapter(),
                }),
                middlewares: withTempFileStorage({
                    adapter: new ToTempFileStorageAdapter(
                        new MemoryFileStorageAdapter(map),
                    ),
                    multipartSettings: { maxParts: 1 },
                }),
            });
            limitedRouter.endpoint({
                url: "/upload",
                method: ["POST"],
                handler: () => HttpRes.text("parsed"),
            });

            const formData = new FormData();
            formData.append("first", "1");
            formData.append("second", "2");
            const request = new Request("https://example.com/upload", {
                method: "POST",
                body: formData,
            });

            const response = await limitedRouter.fetch(request);

            expect(response.status).toBe(500);
        });

        test("Should apply the default multipart limits", async () => {
            router.endpoint({
                url: "/upload",
                method: ["POST"],
                handler: () => HttpRes.text("stored"),
            });

            const formData = new FormData();
            formData.append(
                "upload",
                new File([new Uint8Array(2_000_001)], "big.bin"),
            );
            const request = new Request("https://example.com/upload", {
                method: "POST",
                body: formData,
            });

            const response = await router.fetch(request);

            expect(response.status).toBe(500);
            expect(map.size).toBe(0);
        });

        test("Should pass non-multipart requests through to the handler unchanged", async () => {
            let received: Request | null = null;
            router.endpoint({
                url: "/json",
                method: ["POST"],
                handler: async ({ req }) => {
                    received = req.webReq;
                    return HttpRes.json(await req.json());
                },
            });
            const request = new Request("https://example.com/json", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ a: 1 }),
            });

            const response = await router.fetch(request);

            expect(response.status).toBe(200);
            await expect(response.json()).resolves.toEqual({ a: 1 });
            expect(received).toBe(request);
            expect(map.size).toBe(0);
        });

        test("Should respond with a 500 and store nothing when the multipart body is malformed", async () => {
            router.endpoint({
                url: "/upload",
                method: ["POST"],
                handler: () => HttpRes.text("unreachable"),
            });

            const response = await router.fetch(
                new Request("https://example.com/upload", {
                    method: "POST",
                    headers: {
                        "content-type":
                            "multipart/form-data; boundary=test-boundary",
                    },
                    body: "not a multipart body",
                }),
            );

            expect(response.status).toBe(500);
            expect(map.size).toBe(0);
        });

        test("Should throw a MultipartParsingHttpError with the parser error as cause", async () => {
            const errors: Array<unknown> = [];
            const capturingRouter = new HttpRouter({
                router: defaultHttpRouterAdapter(),
                executionContext: new ExecutionContext({
                    adapter: new AlsExecutionContextAdapter(),
                }),
                middlewares: [
                    async (request, next) => {
                        try {
                            return await next(request);
                        } catch (error: unknown) {
                            errors.push(error);
                            throw error;
                        }
                    },
                    withTempFileStorage({
                        adapter: new ToTempFileStorageAdapter(
                            new MemoryFileStorageAdapter(map),
                        ),
                    }),
                ],
            });
            capturingRouter.endpoint({
                url: "/upload",
                method: ["POST"],
                handler: () => HttpRes.text("unreachable"),
            });

            await capturingRouter.fetch(
                new Request("https://example.com/upload", {
                    method: "POST",
                    headers: {
                        "content-type":
                            "multipart/form-data; boundary=test-boundary",
                    },
                    body: "not a multipart body",
                }),
            );

            expect(errors).toHaveLength(1);
            const [error] = errors;
            expect(error).toBeInstanceOf(MultipartParsingHttpError);
            expect((error as MultipartParsingHttpError).cause).toBeInstanceOf(
                MultipartParseError,
            );
        });
    },
);
