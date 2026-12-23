import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/derivables/_module-exports.js";
import { NoOpFileStorageAdapter } from "@/file-storage/impl/adapters/no-op-file-storage-adapter/no-op-file-storage-adapter.js";
import { noOpFileStorageProvider } from "@/file-storage/impl/adapters/no-op-file-storage-adapter/no-op-file-storage.provider.js";

describe(
    "function: noOpFileStorageProvider",
    { tags: ["Memory", "Implementations", "FileStorage"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a no-op file storage adapter", async () => {
            const { noOpFileStorage } = container.registerProvider(noOpFileStorageProvider());

            await container.init();

            const adapter = container.resolveOrFail(noOpFileStorage);

            expect(adapter).toBeInstanceOf(NoOpFileStorageAdapter);
            expect(await adapter.exists("key")).toBe(false);
            expect(await adapter.getPublicUrl("key")).toBe("");

            await container.deInit();
        });
    },
);
