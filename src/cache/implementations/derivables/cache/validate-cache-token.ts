/**
 * @module Cache
 */

import { resolveCacheTokenAware } from "@/cache/implementations/derivables/cache/resolve-cache-token-aware.js";
import { validateSync } from "@/utilities/_module-exports.js";

import type { CacheTokenAware } from "@/cache/contracts/_module-exports.js";

/**
 * @internal
 */
export function validateCacheToken<TType>(
    cacheTokenAware: CacheTokenAware<TType>,
    value: TType,
): TType {
    const { schema } = resolveCacheTokenAware(cacheTokenAware);
    if (schema && value !== null) {
        return validateSync(schema, value);
    }
    return value;
}
