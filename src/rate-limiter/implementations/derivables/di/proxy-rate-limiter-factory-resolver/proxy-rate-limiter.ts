/**
 * @module RateLimiter
 */

import { RATE_LIMITER_CLASS_TAG } from "@/rate-limiter/implementations/derivables/rate-limiter-factory/rate-limiter.js";
import {
    isInternalSerdeIdentifiable,
    UnexpectedError,
} from "@/utilities/_module-exports.js";

import type {
    DiToken,
    IServiceResolver,
} from "@/di/contracts/_module-exports.js";
import type {
    IRateLimiter,
    IRateLimiterFactoryResolver,
    RateLimiterFactoryCreateSettings,
    RateLimiterState,
} from "@/rate-limiter/contracts/_module-exports.js";
import type { AsyncLazy } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class ProxyRateLimiter<
    TAdapters extends string = string,
> implements IRateLimiter {
    #rateLimiter: IRateLimiter | null = null;

    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<IRateLimiterFactoryResolver<TAdapters>>;
    readonly #adapterName: TAdapters | undefined;
    readonly #resourceKey: string;
    readonly #createSettings: RateLimiterFactoryCreateSettings;

    constructor(
        container: Pick<IServiceResolver, "resolveOrFail">,
        resolverToken: DiToken<IRateLimiterFactoryResolver<TAdapters>>,
        adapterName: TAdapters | undefined,
        resourceKey: string,
        createSettings: RateLimiterFactoryCreateSettings,
    ) {
        this.#container = container;
        this.#resolverToken = resolverToken;
        this.#adapterName = adapterName;
        this.#resourceKey = resourceKey;
        this.#createSettings = createSettings;
    }

    #getRateLimiter(): IRateLimiter {
        const factoryResolver = this.#container.resolveOrFail(
            this.#resolverToken,
        );
        if (this.#rateLimiter === null) {
            this.#rateLimiter = factoryResolver
                .use(this.#adapterName)
                .create(this.#resourceKey, this.#createSettings);
        }
        return this.#rateLimiter;
    }

    internalClassTag(): symbol {
        return RATE_LIMITER_CLASS_TAG;
    }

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
