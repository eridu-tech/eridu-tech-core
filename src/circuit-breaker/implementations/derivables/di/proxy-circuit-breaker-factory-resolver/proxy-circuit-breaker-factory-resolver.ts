/**
 * @module CircuitBreaker
 */

import { ProxyCircuitBreakerFactory } from "@/circuit-breaker/implementations/derivables/di/proxy-circuit-breaker-factory-resolver/proxy-circuit-breaker-factory.js";

import type {
    CircuitBreakerFactoryCreateSettings,
    ICircuitBreaker,
    ICircuitBreakerFactory,
    ICircuitBreakerFactoryResolver,
} from "@/circuit-breaker/contracts/_module-exports.js";
import type {
    DiToken,
    IServiceResolver,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyCircuitBreakerFactoryResolver}.
 *
 * `container` resolves `resolverToken` on every operation, so register
 * the service as a `SINGLETON` when possible.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker/di"`
 * @group Derivables
 */
export type ProxyCircuitBreakerFactoryResolverSettings<
    TAdapters extends string = string,
> = {
    container: Pick<IServiceResolver, "resolveOrFail">;
    resolverToken: DiToken<ICircuitBreakerFactoryResolver<TAdapters>>;
};

/**
 * An {@link ICircuitBreakerFactoryResolver} and {@link ICircuitBreakerFactory}
 * that delegate to a circuit breaker factory resolver registered in a DI
 * container.
 *
 * The container resolves `resolverToken` on every operation. Register the
 * service as a `SINGLETON` when possible: `SCOPED` registrations must be
 * used inside `IContainer.run()`, and `TRANSIENT` registrations create a
 * new resolver per operation, so circuit breaker state is not shared.
 *
 * `use()` returns a lightweight {@link ICircuitBreakerFactory} whose circuit
 * breakers resolve the container when one of their operations is invoked.
 *
 * @template TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker/di"`
 * @group Derivables
 */
export class ProxyCircuitBreakerFactoryResolver<
    TAdapters extends string = string,
>
    implements ICircuitBreakerFactoryResolver<TAdapters>, ICircuitBreakerFactory
{
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<ICircuitBreakerFactoryResolver<TAdapters>>;

    constructor(
        settings: ProxyCircuitBreakerFactoryResolverSettings<TAdapters>,
    ) {
        this.#container = settings.container;
        this.#resolverToken = settings.resolverToken;
    }

    use(adapterName?: TAdapters): ICircuitBreakerFactory {
        return new ProxyCircuitBreakerFactory(
            this.#container,
            this.#resolverToken,
            adapterName,
        );
    }

    create(
        key: string,
        settings?: CircuitBreakerFactoryCreateSettings,
    ): ICircuitBreaker {
        return this.use().create(key, settings);
    }
}
