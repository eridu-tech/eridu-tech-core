import { createStream } from "@/test-utilities/functions/create-stream.js";
import { encode } from "@/test-utilities/functions/encode.js";

import type { LazyFileContent } from "@/lazy-file/types.js";

/**
 * @internal
 */
export function createLazyFileContent(
    chunks: Array<string | Uint8Array<ArrayBuffer>>,
): LazyFileContent {
    const encodedChunks = chunks.map((chunk) =>
        typeof chunk === "string" ? encode(chunk) : chunk,
    );
    return {
        byteLength: encodedChunks.reduce(
            (total, chunk) => total + chunk.byteLength,
            0,
        ),
        stream: createStream(...encodedChunks),
    };
}
