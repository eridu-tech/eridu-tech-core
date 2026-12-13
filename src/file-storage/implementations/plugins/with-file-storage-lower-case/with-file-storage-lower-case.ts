/**
 * @module FileStorage
 */

import type {
    IFileUrlAdapter,
    IFileStorageAdapter,
} from "@/file-storage/contracts/_module-exports.js";
import type { PluginFn } from "@/middleware/contracts/_module-exports.js";

/**
 * Creates a plugin that lowercases every file key passed to a file-storage adapter.
 *
 * Every method that accepts a file key (identifier/path) will have its key
 * converted to lowercase before the call is forwarded to the underlying adapter.
 * This includes public URL generation, signed URL generation, existence checks,
 * streaming, metadata, and all CRUD operations.
 *
 * @returns A middleware plugin that wraps a file-storage adapter.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/plugins"`
 * @group Plugins
 */
export function withFileStorageLowerCase(): PluginFn<
    Partial<IFileUrlAdapter> & IFileStorageAdapter
> {
    return ({ enhance, instance }) => {
        enhance(instance, "getPublicUrl", ({ args: [key, ...rest], next }) => {
            return next([key.toLowerCase(), ...rest]);
        });
        enhance(
            instance,
            "getSignedDownloadUrl",
            ({ args: [key, ...rest], next }) => {
                return next([key.toLowerCase(), ...rest]);
            },
        );
        enhance(
            instance,
            "getSignedUploadUrl",
            ({ args: [key, ...rest], next }) => {
                return next([key.toLowerCase(), ...rest]);
            },
        );
        enhance(instance, "exists", ({ args: [key, ...rest], next }) => {
            return next([key.toLowerCase(), ...rest]);
        });
        enhance(instance, "getStream", ({ args: [key, ...rest], next }) => {
            return next([key.toLowerCase(), ...rest]);
        });
        enhance(instance, "getBytes", ({ args: [key, ...rest], next }) => {
            return next([key.toLowerCase(), ...rest]);
        });
        enhance(instance, "getMetaData", ({ args: [key, ...rest], next }) => {
            return next([key.toLowerCase(), ...rest]);
        });
        enhance(instance, "put", ({ args: [key, ...rest], next }) => {
            return next([key.toLowerCase(), ...rest]);
        });
        enhance(instance, "putStream", ({ args: [key, ...rest], next }) => {
            return next([key.toLowerCase(), ...rest]);
        });
        enhance(
            instance,
            "copy",
            ({ args: [srcKey, destKey, ...rest], next }) => {
                return next([
                    srcKey.toLowerCase(),
                    destKey.toLowerCase(),
                    ...rest,
                ]);
            },
        );
        enhance(
            instance,
            "move",
            ({ args: [srcKey, destKey, ...rest], next }) => {
                return next([
                    srcKey.toLowerCase(),
                    destKey.toLowerCase(),
                    ...rest,
                ]);
            },
        );
        enhance(instance, "removeMany", ({ args: [keys, ...rest], next }) => {
            return next([keys.map((key) => key.toLowerCase()), ...rest]);
        });
        enhance(
            instance,
            "removeByPrefix",
            ({ args: [key, ...rest], next }) => {
                return next([key.toLowerCase(), ...rest]);
            },
        );
    };
}
