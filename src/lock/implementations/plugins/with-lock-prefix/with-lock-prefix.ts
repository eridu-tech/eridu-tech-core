/**
 * @module Lock
 */

import type { ILockAdapter } from "@/lock/contracts/_module-exports.js";
import type { PluginFn } from "@/middleware/contracts/_module-exports.js";

/**
 * Creates a plugin that prefixes all keys passed to a lock adapter.
 *
 * Every method that accepts a lock key will have the given `prefix` prepended
 * before the call is forwarded to the underlying adapter. This is useful for
 * namespacing locks when multiple independent consumers share the same lock
 * backend.
 *
 * @param prefix - The string to prepend to every lock key.
 * @returns A middleware plugin that wraps an `ILockAdapter`.
 *
 * IMPORT_PATH: `"eridu-tech/lock/plugins"`
 * @group Plugins
 */
export function withLockPrefix(prefix: string): PluginFn<ILockAdapter> {
    function withPrefix(key: string): string {
        return prefix + key;
    }
    return ({ enhance, instance }) => {
        enhance(instance, "acquire", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance(instance, "forceRelease", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance(instance, "getState", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance(instance, "refresh", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance(instance, "release", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance(
            instance,
            "removeByPrefix",
            ({ args: [key, ...rest], next }) => {
                return next([withPrefix(key), ...rest]);
            },
        );
    };
}
