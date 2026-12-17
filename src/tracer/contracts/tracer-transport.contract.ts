/**
 * @module Tracer
 */

import type { OneOrArray } from "@/utilities/_module-exports.js";

/**
 * A value that can be attached to a span or an event. Primitives only, so
 * every value maps cleanly onto any tracing backend.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type AttributePrimitive = string | number | boolean;

/**
 * An attribute value, either a single value or a list of values.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type AttributeValue = OneOrArray<AttributePrimitive>;

/**
 * Attribute values keyed by name.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type Attributes = Partial<Record<string, AttributeValue>>;

/**
 * The kind of work a span represents.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export const SPAN_TYPE = {
    /**
     * Work internal to the application.
     */
    INTERNAL: "internal",

    /**
     * Handling of an incoming request.
     */
    SERVER: "server",

    /**
     * An outgoing request to another system.
     */
    CLIENT: "client",

    /**
     * Publishing a message to a queue or a stream.
     */
    PRODUCER: "producer",

    /**
     * Processing a message from a queue or a stream.
     */
    CONSUMER: "consumer",
} as const;

/**
 * Any of the {@link SPAN_TYPE} values.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type SpanType = (typeof SPAN_TYPE)[keyof typeof SPAN_TYPE];

/**
 * Identifies a span and the trace it belongs to, along with its sampling
 * decision and creation-time attributes.
 *
 * Used to reference a span without holding a mutable handle: as the parent of
 * a child span, as the target of a link, or as the span read from the
 * execution context. A live span satisfies it.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type IExternalSpan = {
    /**
     * Identifier of the span, unique within its trace.
     */
    readonly spanId: string;

    /**
     * Identifier of the trace the span belongs to.
     */
    readonly traceId: string;

    /**
     * Whether the span was sampled. Unsampled spans are created but not
     * exported by the backend.
     */
    readonly sampled: boolean;

    /**
     * Attributes attached when the span was created.
     */
    readonly annotations: Attributes;
};

/**
 * A reference from one span to a related span that is not its parent, such as
 * the span that triggered a batched job.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type SpanLink = {
    /**
     * The referenced span.
     */
    readonly span: IExternalSpan;

    /**
     * Attributes describing the relationship.
     */
    readonly attributes: Attributes;
};

/**
 * The possible outcomes of a span.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export const SPAN_STATUS_CODE = {
    /**
     * No outcome was recorded.
     */
    UNSET: "unset",

    /**
     * The work completed successfully.
     */
    SUCCESS: "success",

    /**
     * The work failed.
     */
    FAILURE: "failure",
} as const;

/**
 * Any of the {@link SPAN_STATUS_CODE} values.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type SpanStatusCode =
    (typeof SPAN_STATUS_CODE)[keyof typeof SPAN_STATUS_CODE];

/**
 * The outcome of a span.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type SpanStatus = {
    /**
     * The outcome code.
     */
    code: SpanStatusCode;

    /**
     * Human-readable description of the outcome.
     */
    message?: string;

    /**
     * The error that caused a failed outcome.
     */
    error?: unknown;
};

/**
 * Settings for an event recorded on a span, such as a checkpoint or a caught
 * error. Events are timestamped and have no duration.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type SpanEventTransportSettings = {
    /**
     * Name of the event.
     */
    name: string;

    /**
     * Unix timestamp in ms at which the event occurred.
     */
    startUnixTimestampInMs: number;

    /**
     * Attributes describing the event.
     */
    attributes?: Attributes;
};

/**
 * The data a span exposes beyond its identity: its name and attributes, the
 * kind of work it represents, and its outcome.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type ISpanBase = {
    /**
     * Name of the operation the span represents.
     */
    readonly name: string;

    /**
     * Attributes set on the span.
     */
    readonly attributes: Attributes;

    /**
     * The kind of work the span represents.
     */
    readonly type: SpanType;

    /**
     * The current outcome of the span.
     */
    readonly status: SpanStatus;

    /**
     * Spans related to this one, other than the parent.
     */
    readonly links: Array<SpanLink>;
};

/**
 * An active span: the identity and data of the span, plus the operations used
 * to record what happens while the work it represents is in progress.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type ISpanTransport = ISpanBase &
    IExternalSpan & {
        /**
         * The parent span, or `null` for a root span.
         */
        readonly parent: IExternalSpan | null;

        /**
         * Sets an attribute, overwriting any previous value for the same key.
         *
         * @param key - Attribute name.
         * @param value - Attribute value, or a list of values.
         */
        setAttribute(key: string, value: AttributeValue): void;

        /**
         * Sets the outcome of the span.
         *
         * @param status - The outcome to set.
         */
        setStatus(status: SpanStatus): void;

        /**
         * Records a timestamped event on the span.
         *
         * @param settings - Event name, timestamp, and attributes.
         */
        addEvent(settings: SpanEventTransportSettings): void;

        /**
         * Adds links from this span to related spans.
         *
         * @param links - The links to add.
         */
        addLinks(links: Array<SpanLink>): void;

        /**
         * Ends the span. Later calls on an ended span have no effect.
         *
         * @param endUnixTimestampInMs - Unix timestamp in ms at which the work finished.
         */
        end(endUnixTimestampInMs: number): void;
    };

/**
 * Everything the transport needs to create a span, with every decision already
 * made: parent, sampling, type, links, and timestamps.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type SpanTransportSettings = {
    /**
     * Name of the operation the span represents.
     */
    readonly name: string;

    /**
     * The kind of work the span represents.
     */
    readonly type: SpanType;

    /**
     * The parent span, or `null` to create a root span.
     */
    readonly parent: IExternalSpan | null;

    /**
     * Attributes attached when the span is created.
     */
    readonly annotations: Attributes;

    /**
     * Unix timestamp in ms at which the work started.
     */
    readonly startUnixTimestampInMs: number;

    /**
     * Whether the span should be sampled and exported. Normally inherited
     * from the parent span.
     */
    readonly sampled: boolean;
};

/**
 * Technology-agnostic tracing transport contract.
 *
 * Implement it to send spans to a specific tracing backend (OpenTelemetry,
 * Sentry, Jaeger, etc.) without coupling callers to that backend.
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type ITracerTransport = {
    /**
     * Starts a span from fully resolved settings.
     *
     * @param settings - Name, parent, sampling, type, links, and timestamps.
     * @returns The started span.
     */
    start(settings: SpanTransportSettings): ISpanTransport;
};
