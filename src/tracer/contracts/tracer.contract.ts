/**
 * @module Tracer
 */

import type {
    Attributes,
    AttributeValue,
    IExternalSpan,
    ISpanBase,
    SpanType,
} from "@/tracer/contracts/tracer-transport.contract.js";
import type { Lazy } from "@/utilities/_module-exports.js";

/**
 * An event recorded on the active span.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type SpanEventSettings = {
    /**
     * Name of the event.
     */
    name: string;

    /**
     * Attributes describing the event.
     */
    attributes?: Attributes;
};

/**
 * A read-only view of a span, returned by {@link ITracer.current | `current`}.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type IReadableSpan = ISpanBase & IExternalSpan;

/**
 * Options for the span opened by {@link ITracer.run | `run`}. Only `name` is
 * required; the tracer resolves the rest before reaching the transport.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type SpanSettings = {
    /**
     * Name of the operation the span represents.
     */
    name: string;

    /**
     * The kind of work the span represents.
     * @default SPAN_TYPE.INTERNAL
     */
    type?: SpanType;

    /**
     * The parent the span is attached to.
     * - `undefined` - the span active in the execution context, or a root span
     *   when no span is active.
     * - `null` - forces a root span.
     * @default undefined
     */
    parent?: IExternalSpan | null;

    /**
     * Attributes attached when the span is created.
     */
    attributes?: Attributes;
};

/**
 * Technology-agnostic tracing contract for application code.
 *
 * Spans are nested through the execution context: while an invocable runs
 * inside {@link ITracer.run | `run`}, the span it opened is the active span,
 * and any span created inside becomes its child.
 *
 * Tracing is best-effort: spans are recorded when possible, and a tracing
 * failure never changes the outcome of the traced operation.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type ITracer = {
    /**
     * The span active in the execution context, or `null` when the current
     * scope has no span.
     */
    readonly current: IReadableSpan | null;

    /**
     * Runs an invocable inside a span scope, for synchronous and asynchronous
     * work alike.
     *
     * The span ends when the invocable finishes: successful when it returns or
     * resolves, failed with the reason when it throws or rejects. A throw is
     * rethrown unchanged and a rejection is passed through.
     *
     * @param invocable - The work to trace, returning a value or a promise.
     * @param settings - Span name and optional metadata.
     * @returns Whatever the invocable returns, or a promise for it.
     */
    run<TValue = void>(invocable: Lazy<TValue>, settings: SpanSettings): TValue;

    /**
     * Runs an async iterable inside a span scope and returns a readable stream
     * of its values.
     *
     * The span stays active while the stream is consumed and ends when
     * iteration finishes, fails, or is stopped early.
     *
     * @param stream - The async iterable to trace.
     * @returns A readable stream yielding `stream`'s values.
     */
    runStream<TValue>(stream: AsyncIterable<TValue>): ReadableStream<TValue>;

    /**
     * Sets an attribute on the active span, overwriting any previous value for
     * the same key. Does nothing when no span is active.
     *
     * @param key - Attribute name.
     * @param value - Attribute value, or a list of values.
     */
    setAttribute(key: string, value: AttributeValue): void;

    /**
     * Sets attributes on the active span. Does nothing when no span is
     * active.
     *
     * @param attributes - Attribute values keyed by name.
     */
    setAttributes(attributes: Attributes): void;

    /**
     * Records an event on the active span, timestamped now. Does nothing when
     * no span is active.
     *
     * @param settings - Event name and attributes.
     */
    addEvent(settings: SpanEventSettings): void;
};
