/**
 * @module FileStorage
 */

import { FileStorageResolver } from "@/file-storage/implementations/derivables/file-storage-resolver/_module.js";

import type { DiToken, EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { ISignedFileStorageAdapter } from "@/file-storage/contracts/_module-exports.js";
import type { FileStorageResolverSettings } from "@/file-storage/implementations/derivables/file-storage-resolver/_module.js";

/**
 * Named registry of file-storage adapter tokens.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage"`
 * @group Derivables
 */
export type FileStorageAdapterTokens<TAdapters extends string = string> = Partial<
    Record<TAdapters, DiToken<ISignedFileStorageAdapter>>
>;

/**
 * Settings for {@link fileStorageResolverProvider}.
 *
 * Every adapter is a DI token resolved from the container.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage"`
 * @group Derivables
 */
export type FileStorageResolverProviderSettings<TAdapters extends string = string> =
    EnhancerSetting<FileStorageResolver<TAdapters>> &
        Omit<FileStorageResolverSettings<TAdapters>, "adapters"> & {
            /**
             * Named registry of file-storage adapter tokens.
             */
            adapters: FileStorageAdapterTokens<TAdapters>;
        };

/**
 * The tokens exposed by {@link fileStorageResolverProvider}.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage"`
 * @group Derivables
 */
export type FileStorageResolverExports<TAdapters extends string = string> = {
    fileStorageResolver: FileStorageResolver<TAdapters>;
};

/**
 * Creates a provider factory that registers a {@link FileStorageResolver}.
 *
 * The resolver is initialized automatically after the container is
 * initialized.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `fileStorageResolver` token.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage"`
 * @group Derivables
 */
export function fileStorageResolverProvider<TAdapters extends string = string>(
    settings: FileStorageResolverProviderSettings<TAdapters>,
): ProviderFactory<FileStorageResolverExports<TAdapters>> {
    const { adapters, enhance, ...rest } = settings;
    return (container) => {
        return {
            fileStorageResolver: container.registerFactory({
                label: FileStorageResolver.name,
                enhance,
                deps: adapters,
                factory: (deps) => {
                    return new FileStorageResolver<TAdapters>({
                        ...rest,
                        adapters: deps,
                    });
                },
                onAfterInit: (resolver) => {
                    resolver.init();
                },
            }),
        };
    };
}
