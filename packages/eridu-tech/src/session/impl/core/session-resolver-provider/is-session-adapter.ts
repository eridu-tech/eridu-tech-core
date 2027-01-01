import type { ICacheAdapter } from "@/cache/contracts/_module-exports.js";
import type { ISessionAdapter } from "@/session/contracts/_module-exports.js";

/**
 * @internal
 */
export function isSessionAdapter(
    adapter: ICacheAdapter | ISessionAdapter,
): adapter is ISessionAdapter {
    return "remove" in adapter && typeof adapter.remove === "function";
}
