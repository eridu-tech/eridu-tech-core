/**
 * @module FileStorage
 */

import type {
    IFileUrlAdapter,
    IFileStorageAdapter,
} from "@/file-storage/contracts/_module-exports.js";
import type { PluginFn } from "@/middleware/contracts/_module-exports.js";

/**
 * Creates a plugin that prefixes all file keys passed to a file-storage adapter.
 *
 * Every method that accepts a file key (identifier/path) will have the given
 * `prefix` prepended before the call is forwarded to the underlying adapter.
 * This includes public URL generation, signed URL generation, existence checks,
 * streaming, metadata, and all CRUD operations.
 *
 * @param prefix - The string to prepend to every file key.
 * @returns A middleware plugin that wraps a file-storage adapter.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/plugins"`
 * @group Plugins
 */
export function withFileStoragePrefix(
    prefix: string,
): PluginFn<Partial<IFileUrlAdapter> & IFileStorageAdapter> {
    function withPrefix(key: string): string {
        return prefix + key;
    }
    return ({ enhance }) => {
        enhance("getPublicUrl", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance("getSignedDownloadUrl", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance("getSignedUploadUrl", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance("exists", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance("getStream", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance("getBytes", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance("getMetaData", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance("put", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance("putStream", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
        enhance("copy", ({ args: [srcKey, destKey, ...rest], next }) => {
            return next([withPrefix(srcKey), withPrefix(destKey), ...rest]);
        });
        enhance("move", ({ args: [srcKey, destKey, ...rest], next }) => {
            return next([withPrefix(srcKey), withPrefix(destKey), ...rest]);
        });
        enhance("removeMany", ({ args: [keys, ...rest], next }) => {
            return next([keys.map(withPrefix), ...rest]);
        });
        enhance("removeByPrefix", ({ args: [key, ...rest], next }) => {
            return next([withPrefix(key), ...rest]);
        });
    };
}
