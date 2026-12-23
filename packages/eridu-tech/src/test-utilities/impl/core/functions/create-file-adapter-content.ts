import type { WritableFileAdapterContent } from "@/file-storage/contracts/_module-exports.js";

/**
 * @internal
 */
export function createFileAdapterContent(
    data: Uint8Array,
    settings: Partial<Omit<WritableFileAdapterContent, "data">> = {},
): WritableFileAdapterContent {
    return {
        fileSizeInBytes: data.byteLength,
        contentType: "text/plain",
        contentLanguage: null,
        contentEncoding: null,
        contentDisposition: null,
        cacheControl: null,
        ...settings,
        data,
    };
}
