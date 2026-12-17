/**
 * @module Tracer
 */

import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type {
    Attributes,
    AttributeValue,
    IReadableSpan,
    ITracer,
    ITracerAdapter,
    SpanEventSettings,
    SpanSettings,
} from "@/tracer/contracts/_module-exports.js";
import type { Lazy } from "@/utilities/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/tracer"`
 * @group Transports
 */
export type TracerSettingsBase = {
    executionContext?: IExecutionContext;
};

/**
 * IMPORT_PATH: `"eridu-tech/tracer"`
 * @group Transports
 */
export type TracerSettings = TracerSettingsBase & {
    adapter: ITracerAdapter;
};

/**
 * IMPORT_PATH: `"eridu-tech/tracer"`
 * @group Transports
 */
export class Tracer implements ITracer {
    constructor(settings: TracerSettings) {}

    get current(): IReadableSpan | null {
        throw new Error("Method not implemented.");
    }

    run<TValue = void>(
        invocable: Lazy<TValue>,
        settings: SpanSettings,
    ): TValue {
        throw new Error("Method not implemented.");
    }

    runStream<TValue>(stream: AsyncIterable<TValue>): ReadableStream<TValue> {
        throw new Error("Method not implemented.");
    }

    setAttribute(key: string, value: AttributeValue): void {
        throw new Error("Method not implemented.");
    }

    setAttributes(attributes: Attributes): void {
        throw new Error("Method not implemented.");
    }

    addEvent(settings: SpanEventSettings): void {
        throw new Error("Method not implemented.");
    }
}
