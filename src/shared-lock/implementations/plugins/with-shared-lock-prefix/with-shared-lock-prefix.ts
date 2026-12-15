/**
 * @module SharedLock
 */

import type { PluginFn } from "@/middleware/contracts/_module-exports.js";
import type { ISharedLockAdapter } from "@/shared-lock/contracts/_module-exports.js";

/**
 * Creates a plugin that prefixes all keys passed to a shared-lock adapter.
 *
 * Every method that accepts a lock key will have the given `prefix` prepended
 * before the call is forwarded to the underlying adapter. This applies to both
 * writer and reader operations, including acquire, release, refresh, and
 * force-release methods.
 *
 * @param prefix - The string to prepend to every shared-lock key.
 * @returns A middleware plugin that wraps an `ISharedLockAdapter`.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock/plugins"`
 * @group Plugins
 */
export function withSharedLockPrefix(
    prefix: string,
): PluginFn<ISharedLockAdapter> {
    function withPrefix(key: string): string {
        return prefix + key;
    }
    return ({ enhance, instance }) => {
        enhance(instance, "forceRelease", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance(instance, "getState", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });

        enhance(instance, "acquireWriter", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance(instance, "refreshWriter", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance(instance, "releaseWriter", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });

        enhance(
            instance,
            "acquireReader",
            ({ args: [{ key, ...rest }], next }) => {
                return next([
                    {
                        key: withPrefix(key),
                        ...rest,
                    },
                ]);
            },
        );
        enhance(instance, "refreshReader", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance(instance, "releaseReader", ({ args: [key, ...rest], next }) => {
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
