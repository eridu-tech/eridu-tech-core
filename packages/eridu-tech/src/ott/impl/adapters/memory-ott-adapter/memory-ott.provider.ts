import { MemoryOttAdapter } from "@/ott/impl/adapters/memory-ott-adapter/memory-ott.adapter.js";

import type { EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { MemoryOttEntryData } from "@/ott/impl/adapters/memory-ott-adapter/memory-ott.adapter.js";

/**
 * Settings for {@link memoryOttProvider}.
 */
export type MemoryOttProviderSettings = EnhancerSetting<MemoryOttAdapter> & {
    /**
     * The map used to store one-time password entries.
     */
    map?: Map<string, MemoryOttEntryData>;
};

/**
 * The tokens exposed by {@link memoryOttProvider}.
 */
export type MemoryOttExports = {
    /**
     * The one-time password adapter instance registered by {@link memoryOttProvider}.
     */
    memoryOtt: MemoryOttAdapter;
};

/**
 * Creates a provider factory that registers a {@link MemoryOttAdapter}.
 *
 * The adapter state is cleared when the container is deinitialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `memoryOtt` token.
 */
export function memoryOttProvider(
    settings: MemoryOttProviderSettings = {},
): ProviderFactory<MemoryOttExports> {
    const { map, enhance } = settings;
    return (container) => {
        return {
            memoryOtt: container.registerValue({
                label: MemoryOttAdapter.name,
                enhance,
                value: new MemoryOttAdapter(map),
                onBeforeDeInit: async (adapter) => {
                    await adapter.deInit();
                },
            }),
        };
    };
}
