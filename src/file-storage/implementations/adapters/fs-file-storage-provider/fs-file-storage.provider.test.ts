import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { FsFileStorageAdapter } from "@/file-storage/implementations/adapters/fs-file-storage-adapter/fs-file-storage-adapter.js";
import { fsFileStorageProvider } from "@/file-storage/implementations/adapters/fs-file-storage-provider/fs-file-storage.provider.js";
import {
    createFileAdapterContent,
    encode,
} from "@/test-utilities/functions/_module.js";

describe(
    "function: fsFileStorageProvider",
    { tags: ["FS", "Implementations", "FileStorage"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a fs file storage adapter", async () => {
            const location = await mkdtemp(
                join(tmpdir(), "eridu-file-storage-"),
            );
            try {
                const { fsFileStorage } = container.registerProvider(
                    fsFileStorageProvider({ location }),
                );

                await container.init();

                const adapter = container.resolveOrFail(fsFileStorage);
                await adapter.put(
                    "key",
                    createFileAdapterContent(encode("content")),
                );

                expect(adapter).toBeInstanceOf(FsFileStorageAdapter);
                expect(await adapter.exists("key")).toBe(true);

                await container.deInit();
            } finally {
                await rm(location, { recursive: true, force: true });
            }
        });
    },
);
