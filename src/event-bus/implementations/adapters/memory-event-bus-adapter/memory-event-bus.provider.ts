/**
 * @module EventBus
 */

import { MemoryEventBusAdapter } from "@/event-bus/implementations/adapters/memory-event-bus-adapter/memory-event-bus-adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { MemoryEventBusAdapterSettings } from "@/event-bus/implementations/adapters/memory-event-bus-adapter/memory-event-bus-adapter.js";

/**
 * Settings for {@link memoryEventBusProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/memory-event-bus-adapter"`
 * @group Implementations
 */
export type MemoryEventBusProviderSettings =
    EnhancerSetting<MemoryEventBusAdapter> & MemoryEventBusAdapterSettings;

/**
 * The tokens exposed by {@link memoryEventBusProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/memory-event-bus-adapter"`
 * @group Implementations
 */
export type MemoryEventBusExports = {
    memoryEventBus: MemoryEventBusAdapter;
};

/**
 * Creates a provider factory that registers a {@link MemoryEventBusAdapter}.
 *
 * The adapter listeners are removed when the container is deinitialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `memoryEventBus` token.
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/memory-event-bus-adapter"`
 * @group Implementations
 */
export function memoryEventBusProvider(
    settings: MemoryEventBusProviderSettings = {},
): ProviderFactory<MemoryEventBusExports> {
    const { enhance, ...rest } = settings;
    return (container) => {
        return {
            memoryEventBus: container.registerValue({
                label: MemoryEventBusAdapter.name,
                enhance,
                value: new MemoryEventBusAdapter(rest),
                onBeforeDeInit: (adapter) => {
                    adapter.deInit();
                },
            }),
        };
    };
}
