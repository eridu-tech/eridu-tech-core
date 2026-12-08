import { beforeEach, describe, expect, test, vi } from "vitest";

import { NoOpFileStorageAdapter } from "@/file-storage/implementations/adapters/no-op-file-storage-adapter/_module-exports.js";
import { withFileStorageInferFileTypeOnWrite } from "@/file-storage/implementations/plugins/with-file-storage-infer-file-type-on-write/with-file-storage-infer-file-type-on-write.js";
import { enhanceFactory } from "@/middleware/implementations/enhance-factory/enhance-factory.js";
import { useFactory } from "@/middleware/implementations/use-factory/_module.js";
import { withPluginFactory } from "@/middleware/implementations/with-plugin-factory/_module.js";
import {
    createFileAdapterContent,
    createFileStreamAdapter,
    resolveStream,
} from "@/test-utilities/functions/_module.js";

import type {
    ISignedFileStorageAdapter,
    WritableFileAdapterContent,
} from "@/file-storage/contracts/_module-exports.js";

describe(
    "function: withFileStorageInferFileTypeOnWrite",
    { tags: ["Memory", "Plugins", "Implementations", "FileStorage"] },
    () => {
        const adapter = new NoOpFileStorageAdapter();
        const withPlugin = withPluginFactory(enhanceFactory(useFactory()));
        const zipBytes = new Uint8Array([
            0x50, 0x4b, 0x03, 0x04, 0x00, 0x00, 0x00, 0x00,
        ]);
        const unknownBytes = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);

        beforeEach(() => {
            vi.restoreAllMocks();
            vi.clearAllMocks();
        });
        describe("method: put", () => {
            test("Should infer the content type from the file content", async () => {
                const spy = vi.spyOn(adapter, "put");

                const content: WritableFileAdapterContent =
                    createFileAdapterContent(zipBytes, {
                        contentType: "application/octet-stream",
                    });
                const enhanced = withPlugin(
                    adapter,
                    withFileStorageInferFileTypeOnWrite(),
                );

                await enhanced.put("myKey", content);

                expect(spy).toHaveBeenCalledExactlyOnceWith<
                    Parameters<ISignedFileStorageAdapter["put"]>
                >("myKey", { ...content, contentType: "application/zip" });
            });
            test("Should keep the provided content type when the file type is unknown", async () => {
                const spy = vi.spyOn(adapter, "put");

                const content: WritableFileAdapterContent =
                    createFileAdapterContent(unknownBytes, {
                        contentType: "application/octet-stream",
                    });
                const enhanced = withPlugin(
                    adapter,
                    withFileStorageInferFileTypeOnWrite(),
                );

                await enhanced.put("myKey", content);

                expect(spy).toHaveBeenCalledExactlyOnceWith<
                    Parameters<ISignedFileStorageAdapter["put"]>
                >("myKey", content);
            });
        });
        describe("method: putStream", () => {
            test("Should infer the content type from the file content", async () => {
                const spy = vi.spyOn(adapter, "putStream");

                const enhanced = withPlugin(
                    adapter,
                    withFileStorageInferFileTypeOnWrite(),
                );

                const content = createFileStreamAdapter(zipBytes, {
                    contentType: "application/octet-stream",
                    fileSizeInBytes: null,
                });
                await enhanced.putStream("myKey", content);

                expect(spy).toHaveBeenCalledOnce();
                expect(spy.mock.calls[0]?.[1]).toMatchObject({
                    contentType: "application/zip",
                });
            });
            test("Should keep the provided content type when the file type is unknown", async () => {
                const spy = vi.spyOn(adapter, "putStream");

                const enhanced = withPlugin(
                    adapter,
                    withFileStorageInferFileTypeOnWrite(),
                );

                const content = createFileStreamAdapter(unknownBytes, {
                    contentType: "application/octet-stream",
                    fileSizeInBytes: null,
                });
                await enhanced.putStream("myKey", content);

                expect(spy).toHaveBeenCalledOnce();
                expect(spy.mock.calls[0]?.[1]).toMatchObject({
                    contentType: "application/octet-stream",
                });
                const forwardedData = spy.mock.calls[0]?.[1]?.data;
                const forwardedBytes =
                    forwardedData === undefined
                        ? null
                        : await resolveStream(forwardedData);

                expect(forwardedBytes).toEqual(unknownBytes);
            });
        });
    },
);
