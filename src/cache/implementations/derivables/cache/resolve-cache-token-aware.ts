/**
 * @module Cache
 */

import type {
    CacheToken,
    CacheTokenAware,
} from "@/cache/contracts/_module-exports.js";

/**
 * Normalizes a string key to a `CacheToken` and returns token objects
 * unchanged.
 *
 * @internal
 */
export function resolveCacheTokenAware<TType>(
    cacheTokenAware: CacheTokenAware<TType>,
): CacheToken<TType> {
    if (typeof cacheTokenAware === "string") {
        return {
            cacheKey: cacheTokenAware,
        };
    }
    return cacheTokenAware;
}
