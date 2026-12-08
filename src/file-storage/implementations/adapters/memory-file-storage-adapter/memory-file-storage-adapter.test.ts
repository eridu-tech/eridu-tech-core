import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { MemoryFileStorageAdapter } from "@/file-storage/implementations/adapters/memory-file-storage-adapter/_module-exports.js";
import { fileStorageAdapterTestSuite } from "@/file-storage/implementations/test-utilities/_module-exports.js";
import {
    createFileAdapterContent,
    encode,
} from "@/test-utilities/functions/_module.js";

import type { WritableFileAdapterContent } from "@/file-storage/contracts/_module-exports.js";
import type { MemoryFile } from "@/file-storage/implementations/adapters/memory-file-storage-adapter/_module-exports.js";

describe(
    "class: MemoryFileStorageAdapter",
    { tags: ["Memory", "Adapters", "Implementations", "FileStorage"] },
    () => {
        let map = new Map<string, MemoryFile>();
        let adapter: MemoryFileStorageAdapter;
        beforeEach(() => {
            map = new Map();
            adapter = new MemoryFileStorageAdapter(map);
        });
        afterEach(async () => {
            await adapter.deInit();
        });
        fileStorageAdapterTestSuite({
            createAdapter: () => adapter,
            test,
            beforeEach,
            expect,
            describe,
        });
        describe("method: deInit", () => {
            test("Should clear map", async () => {
                const data = encode("CONTENT");
                const contentType = "text/plain";
                const content: WritableFileAdapterContent =
                    createFileAdapterContent(data, {
                        contentType,
                    });
                await adapter.add("a", content);
                await adapter.add("a", content);
                await adapter.add("b", content);
                await adapter.add("b", content);

                await adapter.deInit();

                expect(map.size).toBe(0);
            });
        });
    },
);
