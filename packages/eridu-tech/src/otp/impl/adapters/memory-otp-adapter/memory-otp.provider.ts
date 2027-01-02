import { MemoryOtpAdapter } from "@/otp/impl/adapters/memory-otp-adapter/memory-otp.adapter.js";

import type { EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { MemoryOtpEntryData } from "@/otp/impl/adapters/memory-otp-adapter/memory-otp.adapter.js";

/**
 * Settings for {@link memoryOtpProvider}.
 */
export type MemoryOtpProviderSettings = EnhancerSetting<MemoryOtpAdapter> & {
    /**
     * The map used to store one-time password entries.
     */
    map?: Map<string, MemoryOtpEntryData>;
};

/**
 * The tokens exposed by {@link memoryOtpProvider}.
 */
export type MemoryOtpExports = {
    /**
     * The one-time password adapter instance registered by {@link memoryOtpProvider}.
     */
    memoryOtp: MemoryOtpAdapter;
};

/**
 * Creates a provider factory that registers a {@link MemoryOtpAdapter}.
 *
 * The adapter state is cleared when the container is deinitialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `memoryOtp` token.
 */
export function memoryOtpProvider(
    settings: MemoryOtpProviderSettings = {},
): ProviderFactory<MemoryOtpExports> {
    const { map, enhance } = settings;
    return (container) => {
        return {
            memoryOtp: container.registerValue({
                label: MemoryOtpAdapter.name,
                enhance,
                value: new MemoryOtpAdapter(map),
                onBeforeDeInit: async (adapter) => {
                    await adapter.deInit();
                },
            }),
        };
    };
}
