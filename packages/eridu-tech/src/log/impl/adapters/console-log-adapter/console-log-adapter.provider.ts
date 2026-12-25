import { ConsoleLogAdapter } from "@/log/impl/adapters/console-log-adapter/console-log.adapter.js";

import type { EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link consoleLogAdapterProvider}.
 */
export type ConsoleLogAdapterProviderSettings = EnhancerSetting<ConsoleLogAdapter>;

/**
 * The tokens exposed by {@link consoleLogAdapterProvider}.
 */
export type ConsoleLogAdapterExports = {
    /** The {@link ConsoleLogAdapter} registered under the `consoleLogAdapter` token. */
    consoleLogAdapter: ConsoleLogAdapter;
};

/**
 * Creates a provider factory that registers a {@link ConsoleLogAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `consoleLogAdapter` token.
 */
export function consoleLogAdapterProvider(
    settings: ConsoleLogAdapterProviderSettings = {},
): ProviderFactory<ConsoleLogAdapterExports> {
    return (container) => {
        return {
            consoleLogAdapter: container.registerValue({
                label: ConsoleLogAdapter.name,
                enhance: settings.enhance,
                value: new ConsoleLogAdapter(),
            }),
        };
    };
}
