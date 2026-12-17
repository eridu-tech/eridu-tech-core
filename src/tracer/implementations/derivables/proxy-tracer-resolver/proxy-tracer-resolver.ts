/**
 * @module Tracer
 */

import { ProxyTracer } from "@/tracer/implementations/derivables/proxy-tracer-resolver/proxy-tracer.js";

import type {
    Attributes,
    AttributeValue,
    IReadableSpan,
    ITracer,
    ITracerResolver,
    SpanEventSettings,
    SpanSettings,
} from "@/tracer/contracts/_module-exports.js";
import type {
    Lazy,
    ProxyResolverSettings,
} from "@/utilities/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyTracerResolver}.
 *
 * `get` is invoked to obtain the underlying resolver on every operation.
 *
 * IMPORT_PATH: `"eridu-tech/tracer"`
 * @group Derivables
 */
export type ProxyTracerResolverSettings<TAdapters extends string = string> =
    ProxyResolverSettings<ITracerResolver<TAdapters>>;

/**
 * An {@link ITracerResolver} and {@link ITracer} that delegate to a tracer
 * resolver resolved through the `get` callback.
 *
 * This class can be used as a container proxy.
 *
 * `use()` returns a lightweight {@link ITracer} that resolves the resolver on
 * each call.
 *
 * @template TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/tracer"`
 * @group Derivables
 */
export class ProxyTracerResolver<
    TAdapters extends string = string,
> implements ITracerResolver<TAdapters> {
    readonly #settings: Required<ProxyTracerResolverSettings<TAdapters>>;

    constructor(settings: ProxyTracerResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    use(adapterName?: TAdapters): ITracer {
        return new ProxyTracer(this.#settings, adapterName);
    }

    get current(): IReadableSpan | null {
        return this.use().current;
    }

    run<TValue = void>(
        invocable: Lazy<TValue>,
        settings: SpanSettings,
    ): TValue {
        return this.use().run(invocable, settings);
    }

    runStream<TValue>(stream: AsyncIterable<TValue>): ReadableStream<TValue> {
        return this.use().runStream(stream);
    }

    setAttribute(key: string, value: AttributeValue): void {
        this.use().setAttribute(key, value);
    }

    setAttributes(attributes: Attributes): void {
        this.use().setAttributes(attributes);
    }

    addEvent(settings: SpanEventSettings): void {
        this.use().addEvent(settings);
    }
}
