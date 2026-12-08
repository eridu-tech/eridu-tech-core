/**
 * @module RateLimiter
 */

import { ProxyRateLimiterFactory } from "@/rate-limiter/implementations/derivables/di/proxy-rate-limiter-factory-resolver/proxy-rate-limiter-factory.js";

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
 * Settings used to construct a {@link ProxyRateLimiterFactoryResolver}.
 *
 * `container` resolves `resolverToken` on every operation, so register
 * the service as a `SINGLETON` when possible.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter/di"`
 * @group Derivables
 */
export type ProxyRateLimiterFactoryResolverSettings<
    TAdapters extends string = string,
> = {
    container: Pick<IServiceResolver, "resolveOrFail">;
    resolverToken: DiToken<IRateLimiterFactoryResolver<TAdapters>>;
};

/**
 * An {@link IRateLimiterFactoryResolver} and {@link IRateLimiterFactory} that
 * delegate to a rate limiter factory resolver registered in a DI container.
 *
 * The container resolves `resolverToken` on every operation. Register the
 * service as a `SINGLETON` when possible: `SCOPED` registrations must be
 * used inside `IContainer.run()`, and `TRANSIENT` registrations create a
 * new resolver per operation.
 *
 * `use()` returns a lightweight {@link IRateLimiterFactory} whose rate
 * limiters resolve the container when one of their operations is invoked.
 *
 * @template TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter/di"`
 * @group Derivables
 */
export class ProxyRateLimiterFactoryResolver<TAdapters extends string = string>
    implements IRateLimiterFactoryResolver<TAdapters>, IRateLimiterFactory
{
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<IRateLimiterFactoryResolver<TAdapters>>;

    constructor(settings: ProxyRateLimiterFactoryResolverSettings<TAdapters>) {
        this.#container = settings.container;
        this.#resolverToken = settings.resolverToken;
    }

    use(adapterName?: TAdapters): IRateLimiterFactory {
        return new ProxyRateLimiterFactory(
            this.#container,
            this.#resolverToken,
            adapterName,
        );
    }

    create(
        key: string,
        settings: RateLimiterFactoryCreateSettings,
    ): IRateLimiter {
        return this.use().create(key, settings);
    }
}
