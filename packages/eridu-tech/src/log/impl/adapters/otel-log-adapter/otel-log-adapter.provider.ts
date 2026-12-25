import { OtelLogAdapter } from "@/log/impl/adapters/otel-log-adapter/otel-log.adapter.js";

import type { EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { OtelLogAdapterSettings } from "@/log/impl/adapters/otel-log-adapter/otel-log.adapter.js";

/**
 * Settings for {@link otelLogAdapterProvider}.
 */
export type OtelLogAdapterProviderSettings = EnhancerSetting<OtelLogAdapter> &
    OtelLogAdapterSettings;

/**
 * The tokens exposed by {@link otelLogAdapterProvider}.
 */
export type OtelLogAdapterExports = {
    /** The {@link OtelLogAdapter} registered under the `otelLogAdapter` token. */
    otelLogAdapter: OtelLogAdapter;
};

/**
 * Creates a provider factory that registers an {@link OtelLogAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `otelLogAdapter` token.
 */
export function otelLogAdapterProvider(
    settings: OtelLogAdapterProviderSettings = {},
): ProviderFactory<OtelLogAdapterExports> {
    const { enhance, ...rest } = settings;
    return (container) => {
        return {
            otelLogAdapter: container.registerValue({
                label: OtelLogAdapter.name,
                enhance,
                value: new OtelLogAdapter(rest),
            }),
        };
    };
}
