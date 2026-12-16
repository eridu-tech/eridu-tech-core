/**
 * @module Log
 */

import { LogLayerLogTransport } from "@/log/implementations/transports/loglayer-log-transport/loglayer-log-transport.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { LogLayerLogTransportSettings } from "@/log/implementations/transports/loglayer-log-transport/loglayer-log-transport.js";

/**
 * Settings for {@link loglayerLogTransportProvider}.
 *
 * The `log` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/log/loglayer-log-transport-provider"`
 * @group Transports
 */
export type LogLayerLogTransportProviderSettings =
    EnhancerSetting<LogLayerLogTransport> &
        ToTokenDeps<Pick<LogLayerLogTransportSettings, "log">> &
        Omit<LogLayerLogTransportSettings, "log">;

/**
 * The tokens exposed by {@link loglayerLogTransportProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/log/loglayer-log-transport-provider"`
 * @group Transports
 */
export type LogLayerLogTransportExports = {
    loglayerLogTransport: LogLayerLogTransport;
};

/**
 * Creates a provider factory that registers a {@link LogLayerLogTransport}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `loglayerLogTransport` token.
 *
 * IMPORT_PATH: `"eridu-tech/log/loglayer-log-transport-provider"`
 * @group Transports
 */
export function loglayerLogTransportProvider(
    settings: LogLayerLogTransportProviderSettings,
): ProviderFactory<LogLayerLogTransportExports> {
    const { log, enhance, ...rest } = settings;
    return (container) => {
        return {
            loglayerLogTransport: container.registerFactory({
                label: LogLayerLogTransport.name,
                enhance,
                deps: {
                    log,
                },
                factory: (deps) => {
                    return new LogLayerLogTransport({
                        log: deps.log,
                        ...rest,
                    });
                },
            }),
        };
    };
}
