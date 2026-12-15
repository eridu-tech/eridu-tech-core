/**
 * @module RateLimiter
 */

import { ProxyRateLimiterFactory } from "@/rate-limiter/implementations/derivables/proxy-rate-limiter-factory-resolver/proxy-rate-limiter-factory.js";

import type {
    IRateLimiter,
    IRateLimiterFactory,
    IRateLimiterFactoryResolver,
    RateLimiterFactoryCreateSettings,
} from "@/rate-limiter/contracts/_module-exports.js";
import type { ProxyResolverSettings } from "@/utilities/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyRateLimiterFactoryResolver}.
 *
 * `get` is invoked to obtain the underlying resolver on every operation.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter"`
 * @group Derivables
 */
export type ProxyRateLimiterFactoryResolverSettings<
    TAdapters extends string = string,
> = ProxyResolverSettings<IRateLimiterFactoryResolver<TAdapters>>;

/**
 * An {@link IRateLimiterFactoryResolver} and {@link IRateLimiterFactory} that
 * delegate to a rate limiter factory resolver resolved through the `get`
 * callback.
 *
 * This class can be used as a container proxy.
 *
 * `use()` returns a lightweight {@link IRateLimiterFactory} whose rate
 * limiters resolve the resolver when one of their operations is invoked.
 *
 * @template TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter"`
 * @group Derivables
 */
export class ProxyRateLimiterFactoryResolver<
    TAdapters extends string = string,
> implements IRateLimiterFactoryResolver<TAdapters> {
    readonly #settings: ProxyRateLimiterFactoryResolverSettings<TAdapters>;

    constructor(settings: ProxyRateLimiterFactoryResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    use(adapterName?: TAdapters): IRateLimiterFactory {
        return new ProxyRateLimiterFactory(adapterName, this.#settings);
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
