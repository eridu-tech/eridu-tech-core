/**
 * @module LazyFile
 */

import { calculateBlobPartsLength } from "@/lazy-file/impl/core/calculate-blob-parts-length.js";
import { ToBytesStream } from "@/lazy-file/impl/core/to-bytes-stream.js";

import type { LazyableFileContent, LazyFileContent } from "@/lazy-file/impl/core/types.js";

/**
 * @internal
 */
export function resolveLazyableFileContent(content: LazyableFileContent): LazyFileContent {
    if (Array.isArray(content)) {
        return {
            stream: new ToBytesStream(content),
            byteLength: calculateBlobPartsLength(content),
        };
    }
    return content;
}
