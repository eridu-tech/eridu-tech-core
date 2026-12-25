import { TO_BYTES } from "@/file-size/contracts/_module-exports.js";

import type { IFileSize } from "@/file-size/contracts/_module-exports.js";

/**
 *
 *
 */
export function isFileSize(value: unknown): value is IFileSize {
    return (
        typeof value === "object" &&
        value !== null &&
        TO_BYTES in value &&
        typeof value[TO_BYTES] === "function"
    );
}
