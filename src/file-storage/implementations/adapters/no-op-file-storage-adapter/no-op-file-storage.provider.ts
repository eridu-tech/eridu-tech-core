/**
 * @module FileStorage
 */

import { NoOpFileStorageAdapter } from "@/file-storage/implementations/adapters/no-op-file-storage-adapter/no-op-file-storage-adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link noOpFileStorageProvider}.
 *
 * @group Implementations
 */
export type NoOpFileStorageExports = {
    noOpFileStorage: NoOpFileStorageAdapter;
};

/**
 * Creates a provider factory that registers a {@link NoOpFileStorageAdapter}.
 *
 * @returns A provider factory exposing the `noOpFileStorage` token.
 *
 * @group Implementations
 */
export function noOpFileStorageProvider(): ProviderFactory<NoOpFileStorageExports> {
    return (container) => {
        return {
            noOpFileStorage: container.registerValue({
                label: NoOpFileStorageAdapter.name,
                value: new NoOpFileStorageAdapter(),
            }),
        };
    };
}
