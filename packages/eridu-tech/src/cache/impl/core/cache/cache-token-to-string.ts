import type { CacheToken } from "@/cache/contracts/_module-exports.js";

/**
 * Extracts the string key from a `CacheToken`.
 *
 * @internal
 */
export function cacheTokenToString<TType>(token: CacheToken<TType>): string {
    return token.cacheKey;
}
