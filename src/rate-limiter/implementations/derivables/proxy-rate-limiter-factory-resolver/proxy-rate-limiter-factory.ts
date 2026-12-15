/**
 * @module RateLimiter
 */

import { ProxyRateLimiter } from "@/rate-limiter/implementations/derivables/proxy-rate-limiter-factory-resolver/proxy-rate-limiter.js";

import type {
    IRateLimiter,
    IRateLimiterFactory,
    RateLimiterFactoryCreateSettings,
} from "@/rate-limiter/contracts/_module-exports.js";
import type { ProxyRateLimiterFactoryResolverSettings } from "@/rate-limiter/implementations/derivables/proxy-rate-limiter-factory-resolver/proxy-rate-limiter-factory-resolver.js";

/**
 * @internal
 */
export class ProxyRateLimiterFactory<
    TAdapters extends string = string,
> implements IRateLimiterFactory {
    readonly #settings: ProxyRateLimiterFactoryResolverSettings<TAdapters>;
    readonly #adapterName: TAdapters | undefined;

    constructor(
        adapterName: TAdapters | undefined,
        settings: ProxyRateLimiterFactoryResolverSettings<TAdapters>,
    ) {
        this.#settings = settings;
        this.#adapterName = adapterName;
    }

    create(
        key: string,
        settings: RateLimiterFactoryCreateSettings,
    ): IRateLimiter {
        return new ProxyRateLimiter(
            this.#settings,
            this.#adapterName,
            key,
            settings,
        );
    }

    clear(): Promise<void> {
        return this.#settings.get().use(this.#adapterName).clear();
    }
}
