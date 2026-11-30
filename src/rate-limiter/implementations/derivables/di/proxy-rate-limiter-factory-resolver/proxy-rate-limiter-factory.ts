/**
 * @module RateLimiter
 */

import { ProxyRateLimiter } from "@/rate-limiter/implementations/derivables/di/proxy-rate-limiter-factory-resolver/proxy-rate-limiter.js";

import type {
    DiToken,
    IServiceResolver,
} from "@/di/contracts/_module-exports.js";
import type {
    IRateLimiter,
    IRateLimiterFactory,
    IRateLimiterFactoryResolver,
    RateLimiterFactoryCreateSettings,
} from "@/rate-limiter/contracts/_module-exports.js";

/**
 * @internal
 */
export class ProxyRateLimiterFactory<
    TAdapters extends string = string,
> implements IRateLimiterFactory {
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<IRateLimiterFactoryResolver<TAdapters>>;
    readonly #adapterName: TAdapters | undefined;

    constructor(
        container: Pick<IServiceResolver, "resolveOrFail">,
        resolverToken: DiToken<IRateLimiterFactoryResolver<TAdapters>>,
        adapterName: TAdapters | undefined,
    ) {
        this.#container = container;
        this.#resolverToken = resolverToken;
        this.#adapterName = adapterName;
    }

    create(
        key: string,
        settings: RateLimiterFactoryCreateSettings,
    ): IRateLimiter {
        return new ProxyRateLimiter(
            this.#container,
            this.#resolverToken,
            this.#adapterName,
            key,
            settings,
        );
    }
}
