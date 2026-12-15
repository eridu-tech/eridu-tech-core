/**
 * @module CircuitBreaker
 */

import { ProxyCircuitBreaker } from "@/circuit-breaker/implementations/derivables/proxy-circuit-breaker-factory-resolver/proxy-circuit-breaker.js";

import type {
    CircuitBreakerFactoryCreateSettings,
    ICircuitBreaker,
    ICircuitBreakerFactory,
} from "@/circuit-breaker/contracts/_module-exports.js";
import type { ProxyCircuitBreakerFactoryResolverSettings } from "@/circuit-breaker/implementations/derivables/proxy-circuit-breaker-factory-resolver/proxy-circuit-breaker-factory-resolver.js";

/**
 * @internal
 */
export class ProxyCircuitBreakerFactory<
    TAdapters extends string = string,
> implements ICircuitBreakerFactory {
    readonly #settings: ProxyCircuitBreakerFactoryResolverSettings<TAdapters>;
    readonly #adapterName: TAdapters | undefined;

    constructor(
        adapterName: TAdapters | undefined,
        settings: ProxyCircuitBreakerFactoryResolverSettings<TAdapters>,
    ) {
        this.#settings = settings;
        this.#adapterName = adapterName;
    }

    create(
        key: string,
        settings?: CircuitBreakerFactoryCreateSettings,
    ): ICircuitBreaker {
        return new ProxyCircuitBreaker(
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
