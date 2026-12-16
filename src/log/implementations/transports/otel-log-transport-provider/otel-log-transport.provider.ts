/**
 * @module Log
 */

import { OtelLogTransport } from "@/log/implementations/transports/otel-log-transport/otel-log-transport.js";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { OtelLogTransportSettings } from "@/log/implementations/transports/otel-log-transport/otel-log-transport.js";

/**
 * Settings for {@link otelLogTransportProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/log/otel-log-transport-provider"`
 * @group Transports
 */
export type OtelLogTransportProviderSettings =
    EnhancerSetting<OtelLogTransport> & OtelLogTransportSettings;

/**
 * The tokens exposed by {@link otelLogTransportProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/log/otel-log-transport-provider"`
 * @group Transports
 */
export type OtelLogTransportExports = {
    otelLogTransport: OtelLogTransport;
};

/**
 * Creates a provider factory that registers an {@link OtelLogTransport}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `otelLogTransport` token.
 *
 * IMPORT_PATH: `"eridu-tech/log/otel-log-transport-provider"`
 * @group Transports
 */
export function otelLogTransportProvider(
    settings: OtelLogTransportProviderSettings = {},
): ProviderFactory<OtelLogTransportExports> {
    const { enhance, ...rest } = settings;
    return (container) => {
        return {
            otelLogTransport: container.registerValue({
                label: OtelLogTransport.name,
                enhance,
                value: new OtelLogTransport(rest),
            }),
        };
    };
}
