/**
 * @module Cache
 */

import { resolveCacheTokenAware } from "@/cache/impl/core/cache/resolve-cache-token-aware.js";
import { validateSync } from "@/utilities/impl/core/_module-exports.js";

import type { CacheTokenAware } from "@/cache/contracts/_module-exports.js";

/**
 * Validates `value` with the token schema when one is present and the value is
 * not `null`, returning the possibly transformed schema output.
 *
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
