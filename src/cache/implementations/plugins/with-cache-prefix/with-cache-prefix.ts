/**
 * @module Cache
 */

import type { ICacheAdapter } from "@/cache/contracts/_module-exports.js";
import type { PluginFn } from "@/middleware/contracts/_module-exports.js";

/**
 * Creates a plugin that prefixes all keys passed to a cache adapter.
 *
 * The prefix is prepended to the keys of `get`, `getAndRemove`, `getOrPut`,
 * `put`, `removeMany`, and `removeByPrefix` before the call is forwarded to the
 * underlying adapter. This is useful for namespacing cache entries when
 * multiple independent consumers share the same cache backend.
 *
 * @param prefix - The string to prepend to every cache key.
 * @returns A middleware plugin that wraps an `ICacheAdapter`.
 *
 * IMPORT_PATH: `"eridu-tech/cache/plugins"`
 * @group Plugins
 */
export function withCachePrefix(prefix: string): PluginFn<ICacheAdapter> {
    function withPrefix(key: string): string {
        return prefix + key;
    }
    return ({ enhance, instance }) => {
        enhance(instance, "get", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance(instance, "getAndRemove", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance(instance, "getOrPut", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance(instance, "put", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance(
            instance,
            "removeByPrefix",
            ({ args: [key, ...rest], next }) => {
                return next([withPrefix(key), ...rest]);
            },
        );
        enhance(instance, "removeMany", ({ args: [keys, ...rest], next }) => {
            return next([keys.map(withPrefix), ...rest]);
        });
    };
}
