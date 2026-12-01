/**
 * @module Semaphore
 */

import type { PluginFn } from "@/middleware/contracts/_module-exports.js";
import type { ISemaphoreAdapter } from "@/semaphore/contracts/_module-exports.js";

/**
 * Creates a plugin that prefixes all keys passed to a semaphore adapter.
 *
 * Every method that accepts a semaphore key will have the given `prefix`
 * prepended before the call is forwarded to the underlying adapter. This is
 * useful for namespacing semaphore state when multiple independent consumers
 * share the same backend.
 *
 * @param prefix - The string to prepend to every semaphore key.
 * @returns A middleware plugin that wraps an `ISemaphoreAdapter`.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore/plugins"`
 * @group Plugins
 */
export function withSemaphorePrefix(
    prefix: string,
): PluginFn<ISemaphoreAdapter> {
    function withPrefix(key: string): string {
        return prefix + key;
    }
    return ({ enhance }) => {
        enhance("acquire", ({ args: [{ key, ...rest }], next }) => {
            return next([
                {
                    key: withPrefix(key),
                    ...rest,
                },
            ]);
        });
        enhance("forceReleaseAll", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance("getState", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance("refresh", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance("release", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
    };
}
