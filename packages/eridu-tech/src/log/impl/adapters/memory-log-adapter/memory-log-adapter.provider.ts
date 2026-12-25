import { MemoryLogAdapter } from "@/log/impl/adapters/memory-log-adapter/memory-log.adapter.js";

import type { EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link memoryLogAdapterProvider}.
 */
export type MemoryLogAdapterProviderSettings = EnhancerSetting<MemoryLogAdapter>;

/**
 * The tokens exposed by {@link memoryLogAdapterProvider}.
 */
export type MemoryLogAdapterExports = {
    /** The {@link MemoryLogAdapter} registered under the `memoryLogAdapter` token. */
    memoryLogAdapter: MemoryLogAdapter;
};

/**
 * Creates a provider factory that registers a {@link MemoryLogAdapter}.
 *
 * The stored entries are cleared when the container is deinitialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `memoryLogAdapter` token.
 */
export function memoryLogAdapterProvider(
    settings: MemoryLogAdapterProviderSettings = {},
): ProviderFactory<MemoryLogAdapterExports> {
    return (container) => {
        return {
            memoryLogAdapter: container.registerValue({
                label: MemoryLogAdapter.name,
                enhance: settings.enhance,
                value: new MemoryLogAdapter(),
                onBeforeDeInit: (adapter) => {
                    adapter.clear();
                },
            }),
        };
    };
}
