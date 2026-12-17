/**
 * @module Tracer
 */

import type {
    Attributes,
    AttributeValue,
    IReadableSpan,
    ITracer,
    SpanEventSettings,
    SpanSettings,
} from "@/tracer/contracts/_module-exports.js";
import type { ProxyTracerResolverSettings } from "@/tracer/implementations/derivables/proxy-tracer-resolver/proxy-tracer-resolver.js";
import type { Lazy } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class ProxyTracer<TAdapters extends string = string> implements ITracer {
    readonly #settings: Pick<
        Required<ProxyTracerResolverSettings<TAdapters>>,
        "get"
    >;

    readonly #adapterName: TAdapters | undefined;

    constructor(
        settings: ProxyTracerResolverSettings<TAdapters>,
        adapterName: TAdapters | undefined,
    ) {
        this.#settings = settings;
        this.#adapterName = adapterName;
    }

    #getTracer(): ITracer {
        const tracerResolver = this.#settings.get();
        return tracerResolver.use(this.#adapterName);
    }

    get current(): IReadableSpan | null {
        return this.#getTracer().current;
    }

    run<TValue = void>(
        invocable: Lazy<TValue>,
        settings: SpanSettings,
    ): TValue {
        return this.#getTracer().run(invocable, settings);
    }

    runStream<TValue>(stream: AsyncIterable<TValue>): ReadableStream<TValue> {
        return this.#getTracer().runStream(stream);
    }

    setAttribute(key: string, value: AttributeValue): void {
        this.#getTracer().setAttribute(key, value);
    }

    setAttributes(attributes: Attributes): void {
        this.#getTracer().setAttributes(attributes);
    }

    addEvent(settings: SpanEventSettings): void {
        this.#getTracer().addEvent(settings);
    }
}
