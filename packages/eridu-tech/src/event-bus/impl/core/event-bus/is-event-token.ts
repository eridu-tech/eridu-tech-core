/**
 * @module EventBus
 */

import type { EventToken } from "@/event-bus/contracts/_module-exports.js";

/**
 * Returns `true` when `value` is an `EventToken`.
 *
 * @internal
 */
export function isEventToken(value: unknown): value is EventToken {
    return (
        typeof value === "object" &&
        value !== null &&
        "eventName" in value &&
        typeof value.eventName === "string"
    );
}
