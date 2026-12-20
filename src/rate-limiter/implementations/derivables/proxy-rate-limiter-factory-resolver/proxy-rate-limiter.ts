/**
 * @module RateLimiter
 */

import { RATE_LIMITER_CLASS_TAG } from "@/rate-limiter/implementations/derivables/rate-limiter-factory/rate-limiter.js";
import {
    isInternalSerdeIdentifiable,
    UnexpectedError,
} from "@/utilities/_module-exports.js";

import type {
    IRateLimiter,
    RateLimiterFactoryCreateSettings,
    RateLimiterState,
} from "@/rate-limiter/contracts/_module-exports.js";
import type { ProxyRateLimiterFactoryResolverSettings } from "@/rate-limiter/implementations/derivables/proxy-rate-limiter-factory-resolver/proxy-rate-limiter-factory-resolver.js";
import type { AsyncLazy } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class ProxyRateLimiter<
    TAdapters extends string = string,
> implements IRateLimiter {
    #rateLimiter: IRateLimiter | null = null;

    readonly #settings: ProxyRateLimiterFactoryResolverSettings<TAdapters>;
    readonly #adapterName: TAdapters | undefined;
    readonly #resourceKey: string;
    readonly #createSettings: RateLimiterFactoryCreateSettings;

    constructor(
        settings: ProxyRateLimiterFactoryResolverSettings<TAdapters>,
        adapterName: TAdapters | undefined,
        resourceKey: string,
        createSettings: RateLimiterFactoryCreateSettings,
    ) {
        this.#settings = settings;
        this.#adapterName = adapterName;
        this.#resourceKey = resourceKey;
        this.#createSettings = createSettings;
    }

    #getRateLimiter(): IRateLimiter {
        const factoryResolver = this.#settings.get();
        if (this.#rateLimiter === null) {
            this.#rateLimiter = factoryResolver
                .use(this.#adapterName)
                .create(this.#resourceKey, this.#createSettings);
        }
        return this.#rateLimiter;
    }

    /**
     * @internal
     */
    internalClassTag(): symbol {
        return RATE_LIMITER_CLASS_TAG;
    }

    /**
     * @internal
     */
    internalSerializationId(): string {
        const rateLimiter = this.#getRateLimiter();
        if (!isInternalSerdeIdentifiable(rateLimiter)) {
            throw UnexpectedError.create(
                "Cannot serialize the resolved rate limiter, it does not implement internal serialization",
            );
        }
        return rateLimiter.internalSerializationId();
    }

    get key(): string {
        return this.#resourceKey;
    }

    get limit(): number {
        return this.#createSettings.limit;
    }

    async getState(): Promise<RateLimiterState> {
        return this.#getRateLimiter().getState();
    }

    async runOrFail<TValue = void>(
        asyncInvocable: AsyncLazy<TValue>,
    ): Promise<TValue> {
        return this.#getRateLimiter().runOrFail(asyncInvocable);
    }

    async reset(): Promise<void> {
        return this.#getRateLimiter().reset();
    }
}
