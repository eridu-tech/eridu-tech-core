import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { MemoryFileStorageAdapter } from "@/file-storage/implementations/adapters/memory-file-storage-adapter/memory-file-storage-adapter.js";
import { SignedFileStorageAdapter } from "@/file-storage/implementations/adapters/signed-file-storage-adapter/signed-file-storage-adapter.js";
import { signedFileStorageProvider } from "@/file-storage/implementations/adapters/signed-file-storage-provider/signed-file-storage.provider.js";
import {
    createFileAdapterContent,
    encode,
} from "@/test-utilities/functions/_module.js";

describe(
    "function: signedFileStorageProvider",
    { tags: ["Memory", "Implementations", "FileStorage"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a signed file storage adapter", async () => {
            const adapterToken = container.registerValue({
                label: MemoryFileStorageAdapter.name,
                value: new MemoryFileStorageAdapter(),
            });
            const { signedFileStorage } = container.registerProvider(
                signedFileStorageProvider({
                    adapter: adapterToken,
                    urlAdapter: {},
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(signedFileStorage);
            await adapter.put(
                "key",
                createFileAdapterContent(encode("content")),
            );

            expect(adapter).toBeInstanceOf(SignedFileStorageAdapter);
            expect(await adapter.exists("key")).toBe(true);
            expect(await adapter.getPublicUrl("key")).toBeNull();

            await container.deInit();
        });
    },
);
