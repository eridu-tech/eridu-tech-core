import { beforeEach, describe, expect, test } from "vite-plus/test";

import { Base64UrlCodecAdapter } from "@/codec/impl/adapters/base-64-url-codec-adapter/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/impl/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/impl/core/_module-exports.js";
import { MemoryFileStorageAdapter } from "@/file-storage/impl/adapters/memory-file-storage-adapter/_module-exports.js";
import {
    FileUrlAdapter,
    FileUrlSigner,
    fileStorageEndpoints,
} from "@/http-router/impl/core/file-storage-endpoints/_module.js";
import {
    HttpRouter,
    defaultHttpRouterAdapter,
} from "@/http-router/impl/core/http-router/http-router/_module.js";

const SECRET = "test-secret";

describe(
    "function: fileStorageEndpoints",
    { tags: ["Memory", "Core", "Impl", "HttpRouter"] },
    () => {
        let router: HttpRouter;
        let adapter: MemoryFileStorageAdapter;
        let urlAdapter: FileUrlAdapter;
        let codec: Base64UrlCodecAdapter;

        beforeEach(() => {
            codec = new Base64UrlCodecAdapter();
            const signer = new FileUrlSigner(SECRET);
            adapter = new MemoryFileStorageAdapter();
            router = new HttpRouter({
                router: defaultHttpRouterAdapter(),
                executionContext: new ExecutionContext({
                    adapter: new AlsExecutionContextAdapter(),
                }),
            });
            fileStorageEndpoints({
                prefix: "/file-storage",
                signer,
                codec,
                httpRouter: router,
                adapter,
            });
            urlAdapter = new FileUrlAdapter({
                signer,
                codec,
                serverUrl: "https://example.com",
                prefix: "file-storage",
                publicKeyPrefixes: ["public/"],
            });
        });

        test("Should upload a file through a signed upload URL", async () => {
            const uploadUrl = await urlAdapter.getSignedUploadUrl("folder/hello.txt", {
                expirationInSeconds: 60,
                contentType: "text/plain",
            });

            const response = await router.fetch(
                new Request(uploadUrl, {
                    method: "PUT",
                    body: "hello world",
                }),
            );

            expect(response.status).toBe(200);
            expect(await adapter.getBytes("folder/hello.txt")).toEqual(
                new TextEncoder().encode("hello world"),
            );
            expect((await adapter.getMetaData("folder/hello.txt"))?.contentType).toBe("text/plain");
        });

        test("Should download a file through a signed download URL", async () => {
            await adapter.put("folder/hello.txt", {
                data: new TextEncoder().encode("hello world"),
                contentType: "text/plain",
                contentDisposition: null,
                contentEncoding: null,
                contentLanguage: null,
                cacheControl: null,
                fileSizeInBytes: 11,
            });
            const downloadUrl = await urlAdapter.getSignedDownloadUrl("folder/hello.txt", {
                expirationInSeconds: 60,
                contentType: "text/plain",
                contentDisposition: "attachment",
            });

            const response = await router.fetch(new Request(downloadUrl));

            expect(response.status).toBe(200);
            expect(await response.text()).toBe("hello world");
            expect(response.headers.get("Content-Type")).toBe("text/plain");
            expect(response.headers.get("Content-Disposition")).toBe("attachment");
        });

        test("Should reject upload and download requests with an invalid signature", async () => {
            const otherUrlAdapter = new FileUrlAdapter({
                signer: new FileUrlSigner("other-secret"),
                codec,
                serverUrl: "https://example.com",
                prefix: "file-storage",
            });
            const uploadUrl = await otherUrlAdapter.getSignedUploadUrl("folder/hello.txt", {
                expirationInSeconds: 60,
                contentType: "text/plain",
            });
            const downloadUrl = await otherUrlAdapter.getSignedDownloadUrl("folder/hello.txt", {
                expirationInSeconds: 60,
                contentType: "text/plain",
                contentDisposition: null,
            });

            const uploadResponse = await router.fetch(
                new Request(uploadUrl, {
                    method: "PUT",
                    body: "hello world",
                }),
            );
            const downloadResponse = await router.fetch(new Request(downloadUrl));

            expect(uploadResponse.status).toBe(403);
            expect(await adapter.exists("folder/hello.txt")).toBe(false);
            expect(downloadResponse.status).toBe(403);
        });

        test("Should return 404 when downloading a missing file", async () => {
            const downloadUrl = await urlAdapter.getSignedDownloadUrl("folder/missing.txt", {
                expirationInSeconds: 60,
                contentType: "text/plain",
                contentDisposition: null,
            });

            const response = await router.fetch(new Request(downloadUrl));

            expect(response.status).toBe(404);
        });

        test("Should serve a file through the public key route", async () => {
            await adapter.put("public/file.txt", {
                data: new TextEncoder().encode("public content"),
                contentType: "text/plain",
                contentDisposition: null,
                contentEncoding: null,
                contentLanguage: null,
                cacheControl: null,
                fileSizeInBytes: 14,
            });
            const publicUrl = await urlAdapter.getPublicUrl("public/file.txt");

            const response = await router.fetch(new Request(publicUrl));

            expect(response.status).toBe(200);
            expect(await response.text()).toBe("public content");
        });

        test("Should return 404 when the public file is missing", async () => {
            const publicUrl = await urlAdapter.getPublicUrl("public/missing.txt");

            const response = await router.fetch(new Request(publicUrl));

            expect(response.status).toBe(404);
        });
    },
);
