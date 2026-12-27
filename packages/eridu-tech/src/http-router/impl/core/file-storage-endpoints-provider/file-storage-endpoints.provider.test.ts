import { beforeEach, describe, expect, test } from "vite-plus/test";

import { Base64UrlCodecAdapter } from "@/codec/impl/adapters/base-64-url-codec-adapter/_module-exports.js";
import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/impl/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/impl/core/_module-exports.js";
import { MemoryFileStorageAdapter } from "@/file-storage/impl/adapters/memory-file-storage-adapter/_module-exports.js";
import { fileStorageEndpointsProvider } from "@/http-router/impl/core/file-storage-endpoints-provider/_module.js";
import {
    FileUrlAdapter,
    FileUrlSigner,
} from "@/http-router/impl/core/file-storage-endpoints/_module.js";
import {
    HttpRouter,
    defaultHttpRouterAdapter,
} from "@/http-router/impl/core/http-router/http-router/_module.js";

describe(
    "function: fileStorageEndpointsProvider",
    { tags: ["Memory", "Core", "Impl", "HttpRouter"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register file storage endpoints on the HTTP router after initialization", async () => {
            const codec = new Base64UrlCodecAdapter();
            const signer = new FileUrlSigner("test-secret");
            const adapter = new MemoryFileStorageAdapter();
            const router = new HttpRouter({
                router: defaultHttpRouterAdapter(),
                executionContext: new ExecutionContext({
                    adapter: new AlsExecutionContextAdapter(),
                }),
            });
            const httpRouterToken = container.registerValue({ label: "httpRouter", value: router });
            const adapterToken = container.registerValue({ label: "adapter", value: adapter });

            container.registerProvider(
                fileStorageEndpointsProvider({
                    prefix: "/file-storage",
                    secret: "test-secret",
                    httpRouter: httpRouterToken,
                    adapter: adapterToken,
                }),
            );

            await container.init();

            const urlAdapter = new FileUrlAdapter({
                signer,
                codec,
                serverUrl: "https://example.com",
                prefix: "file-storage",
            });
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
        });
    },
);
