/**
 * @module Cache
 */

import {
    UnableToGetCacheError,
    UnableToPutCacheError,
    UnableToRemoveByPrefixCacheError,
    UnableToRemoveManyCacheError,
} from "@/cache/contracts/_module-exports.js";
import { ValidationError } from "@/utilities/_module-exports.js";

import type { ICacheAdapter } from "@/cache/contracts/_module-exports.js";
import type { PluginFn } from "@/middleware/contracts/_module-exports.js";

/**
 * Creates a plugin that converts unexpected errors thrown by a cache adapter into `UnableTo*CacheError` errors.
 *
 * Every method of the wrapped `ICacheAdapter` is wrapped in a `try`/`catch` block,
 * and the original error is preserved as the `cause` of the matching error.
 * {@link ValidationError} is rethrown unchanged.
 *
 * - `get` throws {@link UnableToGetCacheError | `UnableToGetCacheError`}
 * - `getAndRemove` throws {@link UnableToGetCacheError | `UnableToGetCacheError`}
 * - `getOrPut` throws {@link UnableToGetCacheError | `UnableToGetCacheError`}
 * - `put` throws {@link UnableToPutCacheError | `UnableToPutCacheError`}
 * - `removeMany` throws {@link UnableToRemoveManyCacheError | `UnableToRemoveManyCacheError`}
 * - `removeByPrefix` throws {@link UnableToRemoveByPrefixCacheError | `UnableToRemoveByPrefixCacheError`}
 *
 * `getAndRemove` and `getOrPut` are optional adapter methods; their enhancements
 * are no-ops for adapters that do not implement them.
 *
 * @returns A middleware plugin that wraps an `ICacheAdapter`.
 *
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 * @internal
 */
export function handleUnexpectedCacheAdapterError<TType = unknown>(): PluginFn<
    ICacheAdapter<TType>
> {
    return ({ enhance, instance }) => {
        enhance(instance, "get", async ({ args: [key], next }) => {
            try {
                return await next();
            } catch (cause) {
                if (cause instanceof ValidationError) {
                    throw cause;
                }
                throw UnableToGetCacheError.create(key, cause);
            }
        });
        enhance(instance, "getAndRemove", async ({ args: [key], next }) => {
            try {
                return await next();
            } catch (cause) {
                if (cause instanceof ValidationError) {
                    throw cause;
                }
                throw UnableToGetCacheError.create(key, cause);
            }
        });
        enhance(instance, "getOrPut", async ({ args: [key], next }) => {
            try {
                return await next();
            } catch (cause) {
                if (cause instanceof ValidationError) {
                    throw cause;
                }
                throw UnableToGetCacheError.create(key, cause);
            }
        });
        enhance(instance, "put", async ({ args: [key], next }) => {
            try {
                await next();
                return;
            } catch (cause) {
                if (cause instanceof ValidationError) {
                    throw cause;
                }
                throw UnableToPutCacheError.create(key, cause);
            }
        });
        enhance(instance, "removeMany", async ({ args: [keys], next }) => {
            try {
                await next();
                return;
            } catch (cause) {
                if (cause instanceof ValidationError) {
                    throw cause;
                }
                throw UnableToRemoveManyCacheError.create(keys, cause);
            }
        });
        enhance(
            instance,
            "removeByPrefix",
            async ({ args: [prefix], next }) => {
                try {
                    await next();
                    return;
                } catch (cause) {
                    if (cause instanceof ValidationError) {
                        throw cause;
                    }
                    throw UnableToRemoveByPrefixCacheError.create(
                        prefix,
                        cause,
                    );
                }
            },
        );
    };
}
