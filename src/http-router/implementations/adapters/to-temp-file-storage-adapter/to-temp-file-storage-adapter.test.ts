/**
 * @module HttpRouter
 */

import { beforeEach, describe, expect, test } from "vitest";

import { MemoryFileStorageAdapter } from "@/file-storage/implementations/adapters/memory-file-storage-adapter/_module-exports.js";
import { ToTempFileStorageAdapter } from "@/http-router/implementations/adapters/to-temp-file-storage-adapter/_module-exports.js";
import {
    createStream,
    encode,
    isUint8ByteArrayEqualityTester,
    resolveStream,
} from "@/test-utilities/functions/_module.js";

import type { MemoryFile } from "@/file-storage/implementations/adapters/memory-file-storage-adapter/_module-exports.js";

describe(
    "class: ToTempFileStorageAdapter",
    { tags: ["Memory", "Adapters", "Implementations", "HttpRouter"] },
    () => {
        expect.addEqualityTesters([isUint8ByteArrayEqualityTester]);

        let map: Map<string, MemoryFile>;
        let adapter: ToTempFileStorageAdapter;

        beforeEach(() => {
            map = new Map();
            adapter = new ToTempFileStorageAdapter(
                new MemoryFileStorageAdapter(map),
            );
        });

        test("Should be an instance of ToTempFileStorageAdapter", () => {
            expect(adapter).toBeInstanceOf(ToTempFileStorageAdapter);
        });

        describe("method: putStream", () => {
            test("Should write the content under the given file name", async () => {
                await adapter.putStream("file.txt", {
                    contentType: "text/plain",
                    fileSizeInBytes: 5,
                    data: createStream(encode("hello")),
                });

                expect(map.get("file.txt")?.data.toString()).toBe("hello");
                expect(map.get("file.txt")?.metadata.contentType).toBe(
                    "text/plain",
                );
            });

            test("Should write multiple chunks", async () => {
                await adapter.putStream("file.txt", {
                    contentType: "text/plain",
                    fileSizeInBytes: 5,
                    data: createStream(encode("hel"), encode("lo")),
                });

                expect(map.get("file.txt")?.data.toString()).toBe("hello");
            });

            test("Should default the content type to application/octet-stream", async () => {
                await adapter.putStream("file.txt", {
                    contentType: null,
                    fileSizeInBytes: 5,
                    data: createStream(encode("hello")),
                });

                expect(map.get("file.txt")?.metadata.contentType).toBe(
                    "application/octet-stream",
                );
            });
        });

        describe("method: getStream", () => {
            test("Should return the stored bytes", async () => {
                await adapter.putStream("file.txt", {
                    contentType: "text/plain",
                    fileSizeInBytes: 5,
                    data: createStream(encode("hello")),
                });

                const bytes = await resolveStream(
                    await adapter.getStream("file.txt"),
                );

                expect(bytes).toEqual(encode("hello"));
            });

            test("Should return null when the file does not exist", async () => {
                await expect(adapter.getStream("missing")).resolves.toBeNull();
            });
        });

        describe("method: clear", () => {
            test("Should remove all stored files", async () => {
                await adapter.putStream("first.txt", {
                    contentType: "text/plain",
                    fileSizeInBytes: 1,
                    data: createStream(encode("a")),
                });
                await adapter.putStream("second.txt", {
                    contentType: "text/plain",
                    fileSizeInBytes: 1,
                    data: createStream(encode("b")),
                });

                await adapter.clear();

                expect(map.size).toBe(0);
                await expect(
                    adapter.getStream("first.txt"),
                ).resolves.toBeNull();
            });

            test("Should resolve when the storage is already empty", async () => {
                await expect(adapter.clear()).resolves.toBeUndefined();
            });
        });
    },
);
