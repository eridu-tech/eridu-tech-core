/**
 * @module Cache
 */

import { resolveCacheTokenAware } from "@/cache/implementations/derivables/cache/resolve-cache-token-aware.js";

import type { CacheTokenAware } from "@/cache/contracts/_module-exports.js";

/**
 * Extracts the string key from a plain key or a `CacheToken`.
 *
 * @internal
 */
export function cacheTokenToString<TType>(
    cacheTokenAware: CacheTokenAware<TType>,
): string {
    return resolveCacheTokenAware(cacheTokenAware).cacheKey;
}
