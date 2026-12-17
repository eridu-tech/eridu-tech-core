/**
 * @module Tracer
 */

import type {
    ISpanAdapter,
    ITracerAdapter,
    SpanAdapterSettings,
} from "@/tracer/contracts/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/tracer/otel-tracer-adapter"`
 * @group Adapters
 */
export class OtelTracerAdapter implements ITracerAdapter {
    start(settings: SpanAdapterSettings): ISpanAdapter {
        throw new Error("Method not implemented.");
    }
}
