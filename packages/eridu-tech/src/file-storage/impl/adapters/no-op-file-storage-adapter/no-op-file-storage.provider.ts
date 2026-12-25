import { NoOpFileStorageAdapter } from "@/file-storage/impl/adapters/no-op-file-storage-adapter/no-op-file-storage.adapter.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * The tokens exposed by {@link noOpFileStorageProvider}.
 */
export type NoOpFileStorageExports = {
    /** The {@link NoOpFileStorageAdapter} registered under the `noOpFileStorage` token. */
    noOpFileStorage: NoOpFileStorageAdapter;
};

/**
 * Creates a provider factory that registers a {@link NoOpFileStorageAdapter}.
 *
 * @returns A provider factory exposing the `noOpFileStorage` token.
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
