/**
 * @module CircuitBreaker
 */

import { ProxyCircuitBreakerFactory } from "@/circuit-breaker/implementations/derivables/proxy-circuit-breaker-factory-resolver/proxy-circuit-breaker-factory.js";

import type {
    CircuitBreakerFactoryCreateSettings,
    ICircuitBreaker,
    ICircuitBreakerFactory,
    ICircuitBreakerFactoryResolver,
} from "@/circuit-breaker/contracts/_module-exports.js";
import type { ProxyResolverSettings } from "@/utilities/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyCircuitBreakerFactoryResolver}.
 *
 * `get` is invoked to obtain the underlying resolver on every operation.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker"`
 * @group Derivables
 */
export type ProxyCircuitBreakerFactoryResolverSettings<
    TAdapters extends string = string,
> = ProxyResolverSettings<ICircuitBreakerFactoryResolver<TAdapters>>;

/**
 * An {@link ICircuitBreakerFactoryResolver} and {@link ICircuitBreakerFactory}
 * that delegate to a circuit breaker factory resolver resolved through the
 * `get` callback.
 *
 * This class can be used as a container proxy.
 *
 * `use()` returns a lightweight {@link ICircuitBreakerFactory} whose circuit
 * breakers resolve the resolver when one of their operations is invoked.
 *
 * @template TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker"`
 * @group Derivables
 */
export class ProxyCircuitBreakerFactoryResolver<
    TAdapters extends string = string,
> implements ICircuitBreakerFactoryResolver<TAdapters> {
    readonly #settings: ProxyCircuitBreakerFactoryResolverSettings<TAdapters>;

    constructor(
        settings: ProxyCircuitBreakerFactoryResolverSettings<TAdapters>,
    ) {
        this.#settings = settings;
    }

    use(adapterName?: TAdapters): ICircuitBreakerFactory {
        return new ProxyCircuitBreakerFactory(adapterName, this.#settings);
    }

    create(
        key: string,
        settings?: CircuitBreakerFactoryCreateSettings,
    ): ICircuitBreaker {
        return this.use().create(key, settings);
    }

    clear(): Promise<void> {
        return this.use().clear();
    }
}
