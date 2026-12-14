import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { MemoryFileStorageAdapter } from "@/file-storage/implementations/adapters/memory-file-storage-adapter/memory-file-storage-adapter.js";
import { memoryFileStorageProvider } from "@/file-storage/implementations/adapters/memory-file-storage-provider/memory-file-storage.provider.js";
import {
    createFileAdapterContent,
    encode,
} from "@/test-utilities/functions/_module.js";

describe(
    "function: memoryFileStorageProvider",
    { tags: ["Memory", "Implementations", "FileStorage"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a memory file storage adapter", async () => {
            const { memoryFileStorage } = container.registerProvider(
                memoryFileStorageProvider(),
            );

            await container.init();

            const adapter = container.resolveOrFail(memoryFileStorage);
            await adapter.put(
                "key",
                createFileAdapterContent(encode("content")),
            );

            expect(adapter).toBeInstanceOf(MemoryFileStorageAdapter);
            expect(await adapter.exists("key")).toBe(true);

            await container.deInit();

            expect(await adapter.exists("key")).toBe(false);
        });
    },
);
