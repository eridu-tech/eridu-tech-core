/**
 * @module Tracer
 */

import { Tracer } from "@/tracer/implementations/derivables/tracer/_module-exports.js";
import {
    DefaultAdapterNotDefinedError,
    UnregisteredAdapterError,
} from "@/utilities/_module-exports.js";

import type {
    Attributes,
    AttributeValue,
    IReadableSpan,
    ITracer,
    ITracerTransport,
    ITracerResolver,
    SpanEventSettings,
    SpanSettings,
} from "@/tracer/contracts/_module-exports.js";
import type { TracerSettingsBase } from "@/tracer/implementations/derivables/tracer/_module-exports.js";
import type { IInitizable, Lazy } from "@/utilities/_module-exports.js";

/**
 * Named registry of tracer adapters. Each key is an adapter alias and the
 * corresponding value is the adapter instance.
 *
 * IMPORT_PATH: `"eridu-tech/tracer"`
 * @group Derivables
 */
export type TracerAdapters<TAdapters extends string = string> = Partial<
    Record<TAdapters, ITracerTransport>
>;

/**
 * Configuration for `TracerResolver`.
 * Registers named tracer adapters and designates a default.
 *
 * IMPORT_PATH: `"eridu-tech/tracer"`
 * @group Derivables
 */
export type TracerResolverSettings<TAdapters extends string = string> =
    TracerSettingsBase & {
        /**
         * Named registry of tracer adapters.
         */
        adapters: TracerAdapters<TAdapters>;

        /**
         * The alias of the adapter to use when none is explicitly specified.
         * Must be a key in the `adapters` map.
         */
        defaultAdapter?: NoInfer<TAdapters>;
    };

/**
 * Creates a tracer for each registered adapter alias.
 * Call `init()` before selecting a tracer.
 *
 * IMPORT_PATH: `"eridu-tech/tracer"`
 * @group Derivables
 */
export class TracerResolver<TAdapters extends string = string>
    implements ITracerResolver<TAdapters>, IInitizable
{
    readonly #settings: TracerResolverSettings<TAdapters>;

    readonly #tracers = {} as Partial<Record<TAdapters, Tracer>>;

    constructor(settings: TracerResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    init(): void {
        const { adapters, ...rest } = this.#settings;
        for (const adapterName in adapters) {
            const adapter = adapters[adapterName];
            if (adapter === undefined) {
                continue;
            }
            this.#tracers[adapterName] = new Tracer({
                ...rest,
                adapter,
            });
        }
    }

    use(
        adapterName: TAdapters | undefined = this.#settings.defaultAdapter,
    ): ITracer {
        if (adapterName === undefined) {
            throw DefaultAdapterNotDefinedError.create(
                Tracer.name,
                Object.keys(this.#settings.adapters),
            );
        }
        const tracer = this.#tracers[adapterName];
        if (tracer === undefined) {
            throw UnregisteredAdapterError.create(
                adapterName,
                Object.keys(this.#settings.adapters),
            );
        }
        return tracer;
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
