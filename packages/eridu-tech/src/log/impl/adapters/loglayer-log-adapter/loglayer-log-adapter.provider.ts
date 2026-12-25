import { LogLayerLogAdapter } from "@/log/impl/adapters/loglayer-log-adapter/loglayer-log.adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { LogLayerLogAdapterSettings } from "@/log/impl/adapters/loglayer-log-adapter/loglayer-log.adapter.js";

/**
 * Settings for {@link loglayerLogAdapterProvider}.
 *
 * The `log` setting is a DI token resolved from the container.
 */
export type LogLayerLogAdapterProviderSettings = EnhancerSetting<LogLayerLogAdapter> &
    ToTokenDeps<Pick<LogLayerLogAdapterSettings, "log">> &
    Omit<LogLayerLogAdapterSettings, "log">;

/**
 * The tokens exposed by {@link loglayerLogAdapterProvider}.
 */
export type LogLayerLogAdapterExports = {
    /** The {@link LogLayerLogAdapter} registered under the `loglayerLogAdapter` token. */
    loglayerLogAdapter: LogLayerLogAdapter;
};

/**
 * Creates a provider factory that registers a {@link LogLayerLogAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `loglayerLogAdapter` token.
 */
export function loglayerLogAdapterProvider(
    settings: LogLayerLogAdapterProviderSettings,
): ProviderFactory<LogLayerLogAdapterExports> {
    const { log, enhance, ...rest } = settings;
    return (container) => {
        return {
            loglayerLogAdapter: container.registerFactory({
                label: LogLayerLogAdapter.name,
                enhance,
                deps: {
                    log,
                },
                factory: (deps) => {
                    return new LogLayerLogAdapter({
                        log: deps.log,
                        ...rest,
                    });
                },
            }),
        };
    };
}
