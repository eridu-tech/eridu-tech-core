/**
 * @module LazyFile
 */

import { calculateBlobPartsLength } from "@/lazy-file/calculate-blob-parts-length.js";
import { ToBytesStream } from "@/lazy-file/to-bytes-stream.js";

import type {
    LazyableFileContent,
    LazyFileContent,
} from "@/lazy-file/types.js";

/**
 * @internal
 */
export function resolveLazyableFileContent(
    content: LazyableFileContent,
): LazyFileContent {
    if (Array.isArray(content)) {
        return {
            stream: new ToBytesStream(content),
            byteLength: calculateBlobPartsLength(content),
        };
    }
    return content;
}
