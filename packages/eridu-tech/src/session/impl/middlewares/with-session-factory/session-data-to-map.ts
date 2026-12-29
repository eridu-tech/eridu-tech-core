import type { SessionData } from "@/session/contracts/_module-exports.js";

/**
 * @internal
 */
export function sessionDataToMap(data: SessionData): Map<string, unknown> {
    return new Map<string, unknown>(Object.entries(data));
}
