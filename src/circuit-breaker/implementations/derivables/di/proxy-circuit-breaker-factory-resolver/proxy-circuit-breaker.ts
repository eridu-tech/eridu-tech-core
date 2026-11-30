/**
 * @module CircuitBreaker
 */

import { CIRCUIT_BREAKER_CLASS_TAG } from "@/circuit-breaker/implementations/derivables/circuit-breaker-factory/circuit-breaker.js";
import {
    isInternalSerdeIdentifiable,
    UnexpectedError,
} from "@/utilities/_module-exports.js";

import type {
    CircuitBreakerFactoryCreateSettings,
    CircuitBreakerState,
    ICircuitBreaker,
    ICircuitBreakerFactoryResolver,
} from "@/circuit-breaker/contracts/_module-exports.js";
import type {
    DiToken,
    IServiceResolver,
} from "@/di/contracts/_module-exports.js";
import type {
    AsyncLazy,
    InternalSerdeIdentifiable,
} from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class ProxyCircuitBreaker<TAdapters extends string = string>
    implements ICircuitBreaker, InternalSerdeIdentifiable
{
    #circuitBreaker: ICircuitBreaker | null = null;

    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<ICircuitBreakerFactoryResolver<TAdapters>>;
    readonly #adapterName: TAdapters | undefined;
    readonly #resourceKey: string;
    readonly #createSettings: CircuitBreakerFactoryCreateSettings | undefined;

    constructor(
        container: Pick<IServiceResolver, "resolveOrFail">,
        resolverToken: DiToken<ICircuitBreakerFactoryResolver<TAdapters>>,
        adapterName: TAdapters | undefined,
        resourceKey: string,
        createSettings: CircuitBreakerFactoryCreateSettings | undefined,
    ) {
        this.#container = container;
        this.#resolverToken = resolverToken;
        this.#adapterName = adapterName;
        this.#resourceKey = resourceKey;
        this.#createSettings = createSettings;
    }

    #getCircuitBreaker(): ICircuitBreaker {
        const factoryResolver = this.#container.resolveOrFail(
            this.#resolverToken,
        );
        if (this.#circuitBreaker === null) {
            this.#circuitBreaker = factoryResolver
                .use(this.#adapterName)
                .create(this.#resourceKey, this.#createSettings);
        }
        return this.#circuitBreaker;
    }

    internalClassTag(): symbol {
        return CIRCUIT_BREAKER_CLASS_TAG;
    }

    internalSerializationId(): string {
        const circuitBreaker = this.#getCircuitBreaker();
        if (!isInternalSerdeIdentifiable(circuitBreaker)) {
            throw UnexpectedError.create(
                "Cannot serialize the resolved circuit breaker, it does not implement internal serialization",
            );
        }
        return circuitBreaker.internalSerializationId();
    }

    get key(): string {
        return this.#resourceKey;
    }

    async getState(): Promise<CircuitBreakerState> {
        return this.#getCircuitBreaker().getState();
    }

    async runOrFail<TValue = void>(
        asyncInvocable: AsyncLazy<TValue>,
    ): Promise<TValue> {
        return this.#getCircuitBreaker().runOrFail(asyncInvocable);
    }

    async isolate(): Promise<void> {
        return this.#getCircuitBreaker().isolate();
    }

    async reset(): Promise<void> {
        return this.#getCircuitBreaker().reset();
    }
}
