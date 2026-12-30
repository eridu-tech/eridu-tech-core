import { validateSync } from "@/utilities/impl/core/_module-exports.js";

import type { CacheToken } from "@/cache/contracts/_module-exports.js";

/**
 * Validates `value` with the token schema when one is present and the value is
 * not `null`, returning the possibly transformed schema output.
 *
 * @internal
 */
export function validateCacheToken<TType>(token: CacheToken<TType>, value: TType): TType {
    const { schema } = token;
    if (schema && value !== null) {
        return validateSync(schema, value);
    }
    return value;
}
