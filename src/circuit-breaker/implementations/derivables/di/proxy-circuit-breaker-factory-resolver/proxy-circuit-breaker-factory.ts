/**
 * @module CircuitBreaker
 */

import { ProxyCircuitBreaker } from "@/circuit-breaker/implementations/derivables/di/proxy-circuit-breaker-factory-resolver/proxy-circuit-breaker.js";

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
 * @internal
 */
export class ProxyCircuitBreakerFactory<
    TAdapters extends string = string,
> implements ICircuitBreakerFactory {
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<ICircuitBreakerFactoryResolver<TAdapters>>;
    readonly #adapterName: TAdapters | undefined;

    constructor(
        container: Pick<IServiceResolver, "resolveOrFail">,
        resolverToken: DiToken<ICircuitBreakerFactoryResolver<TAdapters>>,
        adapterName: TAdapters | undefined,
    ) {
        this.#container = container;
        this.#resolverToken = resolverToken;
        this.#adapterName = adapterName;
    }

    create(
        key: string,
        settings?: CircuitBreakerFactoryCreateSettings,
    ): ICircuitBreaker {
        return new ProxyCircuitBreaker(
            this.#container,
            this.#resolverToken,
            this.#adapterName,
            key,
            settings,
        );
    }
}
