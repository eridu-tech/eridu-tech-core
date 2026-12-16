/**
 * @module Log
 */

import { ConsoleLogTransport } from "@/log/implementations/transports/console-log-transport/console-log-transport.js";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link consoleLogTransportProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/log/console-log-transport-provider"`
 * @group Transports
 */
export type ConsoleLogTransportProviderSettings =
    EnhancerSetting<ConsoleLogTransport>;

/**
 * The tokens exposed by {@link consoleLogTransportProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/log/console-log-transport-provider"`
 * @group Transports
 */
export type ConsoleLogTransportExports = {
    consoleLogTransport: ConsoleLogTransport;
};

/**
 * Creates a provider factory that registers a {@link ConsoleLogTransport}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `consoleLogTransport` token.
 *
 * IMPORT_PATH: `"eridu-tech/log/console-log-transport-provider"`
 * @group Transports
 */
export function consoleLogTransportProvider(
    settings: ConsoleLogTransportProviderSettings = {},
): ProviderFactory<ConsoleLogTransportExports> {
    return (container) => {
        return {
            consoleLogTransport: container.registerValue({
                label: ConsoleLogTransport.name,
                enhance: settings.enhance,
                value: new ConsoleLogTransport(),
            }),
        };
    };
}
