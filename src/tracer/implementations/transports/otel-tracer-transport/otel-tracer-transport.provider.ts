/**
 * @module Tracer
 */

import { OtelTracerTransport } from "@/tracer/implementations/transports/otel-tracer-transport/otel-tracer-transport.js";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { OtelTracerTransportSettings } from "@/tracer/implementations/transports/otel-tracer-transport/otel-tracer-transport.js";

/**
 * Settings for {@link otelTracerTransportProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/otel-tracer-transport"`
 * @group Transports
 */
export type OtelTracerTransportProviderSettings =
    EnhancerSetting<OtelTracerTransport> & OtelTracerTransportSettings;

/**
 * The tokens exposed by {@link otelTracerTransportProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/otel-tracer-transport"`
 * @group Transports
 */
export type OtelTracerTransportExports = {
    otelTracerTransport: OtelTracerTransport;
};

/**
 * Creates a provider factory that registers an {@link OtelTracerTransport}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `otelTracerTransport` token.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/otel-tracer-transport"`
 * @group Transports
 */
export function otelTracerTransportProvider(
    settings: OtelTracerTransportProviderSettings = {},
): ProviderFactory<OtelTracerTransportExports> {
    const { enhance, ...rest } = settings;
    return (container) => {
        return {
            otelTracerTransport: container.registerValue({
                label: OtelTracerTransport.name,
                enhance,
                value: new OtelTracerTransport(rest),
            }),
        };
    };
}
