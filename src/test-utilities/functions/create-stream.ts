import type { FileAdapterStream } from "@/file-storage/contracts/file-storage-adapter.contract.js";

/**
 * @internal
 */
export function createStream(
    ...chunks: Array<Uint8Array<ArrayBuffer>>
): FileAdapterStream {
    return {
        async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array> {
            for (const chunk of chunks) {
                yield Promise.resolve(chunk);
            }
        },
    };
}
