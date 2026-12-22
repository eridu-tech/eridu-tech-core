import type { WritableFileAdapterStream } from "@/file-storage/contracts/_module-exports.js";

/**
 * @internal
 */
export function createFileStreamAdapter(
    data: Uint8Array,
    settings: Partial<Omit<WritableFileAdapterStream, "data">> = {},
): WritableFileAdapterStream {
    return {
        data: (async function* generate(): AsyncGenerator<Uint8Array> {
            await Promise.resolve();
            yield data;
        })(),
        fileSizeInBytes: data.byteLength,
        contentType: "text/plain",
        contentLanguage: null,
        contentEncoding: null,
        contentDisposition: null,
        cacheControl: null,
        ...settings,
    };
}
