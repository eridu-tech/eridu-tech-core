/**
 * @module Tracer
 */

import { trace } from "@opentelemetry/api";

import type { Tracer } from "@opentelemetry/api";

import type {
    ISpanTransport,
    ITracerTransport,
    SpanTransportSettings,
} from "@/tracer/contracts/_module-exports.js";

/**
 * Configuration for `OtelTracerTransport`.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/otel-tracer-transport"`
 * @group Transports
 */
export type OtelTracerTransportSettings = {
    /**
     * The OpenTelemetry Tracer that creates spans.
     *
     * @default
     * ```ts
     * import { trace } from "@opentelemetry/api";
     *
     * trace.getTracer("eridu-tech")
     * ```
     */
    tracer?: Tracer;
};

/**
 * Sends spans to an OpenTelemetry `Tracer`.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/otel-tracer-transport"`
 * @group Transports
 */
export class OtelTracerTransport implements ITracerTransport {
    readonly #otelTracer: Tracer;

    constructor(settings: OtelTracerTransportSettings = {}) {
        const { tracer = trace.getTracer("eridu-tech") } = settings;

        this.#otelTracer = tracer;
    }

    start(_settings: SpanTransportSettings): ISpanTransport {
        throw new Error("Method not implemented.");
    }
}
