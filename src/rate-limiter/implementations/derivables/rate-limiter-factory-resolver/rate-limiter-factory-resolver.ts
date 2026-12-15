/**
 * @module RateLimiter
 */

import { RateLimiterFactory } from "@/rate-limiter/implementations/derivables/rate-limiter-factory/_module.js";
import {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    UnregisteredAdapterError,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    DefaultAdapterNotDefinedError,
} from "@/utilities/_module-exports.js";

import type {
    IRateLimiterFactoryResolver,
    IRateLimiterFactory,
    IRateLimiterAdapter,
    IRateLimiter,
    RateLimiterFactoryCreateSettings,
} from "@/rate-limiter/contracts/_module-exports.js";
import type { RateLimiterFactorySettingsBase } from "@/rate-limiter/implementations/derivables/rate-limiter-factory/_module.js";
import type { IInitizable } from "@/utilities/_module-exports.js";

/**
 * Configuration for `RateLimiterFactoryResolver`.
 * Provide named adapters and optionally select a default.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter"`
 * @group Derivables
 */
export type RateLimiterAdapters<TAdapters extends string> = Partial<
    Record<TAdapters, IRateLimiterAdapter>
>;

/**
 * Configuration for `RateLimiterFactoryResolver`.
 * Registers named rate-limiter adapters and optionally designates a default.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter"`
 * @group Derivables
 */
export type RateLimiterFactoryResolverSettings<TAdapters extends string> =
    RateLimiterFactorySettingsBase & {
        /**
         * Named registry of rate-limiter adapters. Each key is an adapter alias and the corresponding value is the adapter instance.
         */
        adapters: RateLimiterAdapters<TAdapters>;

        /**
         * The alias of the adapter to use when none is explicitly specified. Must be a key in the `adapters` map.
         */
        defaultAdapter?: NoInfer<TAdapters>;
    };

/**
 * Resolves named rate-limiter adapters to factories.
 * Call `init()` before selecting a factory.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter"`
 * @group Derivables
 */
export class RateLimiterFactoryResolver<TAdapters extends string = string>
    implements IRateLimiterFactoryResolver<TAdapters>, IInitizable
{
    readonly #settings: RateLimiterFactoryResolverSettings<TAdapters>;

    constructor(settings: RateLimiterFactoryResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    readonly #factories = {} as Partial<Record<TAdapters, RateLimiterFactory>>;

    init(): void {
        const { adapters, ...rest } = this.#settings;
        for (const adapterName in adapters) {
            const adapter = this.#settings.adapters[adapterName];
            if (adapter === undefined) {
                continue;
            }
            const factory = new RateLimiterFactory({
                ...rest,
                adapter,
                serializationId: adapterName,
            });
            factory.init();
            this.#factories[adapterName] = factory;
        }
    }

    use(
        adapterName: TAdapters | undefined = this.#settings.defaultAdapter,
    ): IRateLimiterFactory {
        if (adapterName === undefined) {
            throw DefaultAdapterNotDefinedError.create(
                RateLimiterFactoryResolver.name,
                Object.keys(this.#settings.adapters),
            );
        }
        const factory = this.#factories[adapterName];
        if (factory === undefined) {
            throw UnregisteredAdapterError.create(
                adapterName,
                Object.keys(this.#settings.adapters),
            );
        }
        return factory;
    }

    create(
        key: string,
        settings: RateLimiterFactoryCreateSettings,
    ): IRateLimiter {
        return this.use().create(key, settings);
    }

    clear(): Promise<void> {
        return this.use().clear();
    }
}
