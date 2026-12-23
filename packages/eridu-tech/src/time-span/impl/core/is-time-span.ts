/**
 * @module TimeSpan
 */

import { TO_MILLISECONDS } from "@/time-span/contracts/_module-exports.js";

import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/time-span"`
 * @group Implementations
 */
export function isTimeSpan(value: unknown): value is ITimeSpan {
    return (
        typeof value === "object" &&
        value !== null &&
        TO_MILLISECONDS in value &&
        typeof value[TO_MILLISECONDS] === "function"
    );
}
