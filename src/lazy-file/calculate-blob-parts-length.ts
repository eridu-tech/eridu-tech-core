/**
 * @module LazyFile
 */

import type { BlobPart } from "node:buffer";

/**
 * @internal
 */
export function calculateBlobPartsLength(content: Array<BlobPart>): number {
    let byteSize = 0;
    const encoder = new TextEncoder();
    for (const blobPart of content) {
        if (typeof blobPart === "string") {
            byteSize += encoder.encode(blobPart).byteLength;
        } else if (blobPart instanceof Blob) {
            byteSize += blobPart.size;
        } else if (blobPart instanceof ArrayBuffer) {
            byteSize += new Uint8Array(blobPart).byteLength;
        } else {
            byteSize += new Uint8Array(
                blobPart.buffer,
                blobPart.byteOffset,
                blobPart.byteLength,
            ).byteLength;
        }
    }
    return byteSize;
}
