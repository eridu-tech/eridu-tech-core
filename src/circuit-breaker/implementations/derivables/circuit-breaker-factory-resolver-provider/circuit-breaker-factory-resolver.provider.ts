/**
 * @module CircuitBreaker
 */

import { CircuitBreakerFactoryResolver } from "@/circuit-breaker/implementations/derivables/circuit-breaker-factory-resolver/_module.js";

import type { ICircuitBreakerAdapter } from "@/circuit-breaker/contracts/_module-exports.js";
import type { CircuitBreakerFactoryResolverSettings } from "@/circuit-breaker/implementations/derivables/circuit-breaker-factory-resolver/_module.js";
import type {
    DiToken,
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";

/**
 * Named registry of circuit-breaker adapter tokens.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker"`
 * @group Derivables
 */
export type CircuitBreakerAdapterTokens<TAdapters extends string = string> =
    Partial<Record<TAdapters, DiToken<ICircuitBreakerAdapter>>>;

/**
 * Settings for {@link circuitBreakerFactoryResolverProvider}.
 *
 * Every adapter is a DI token resolved from the container.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker"`
 * @group Derivables
 */
export type CircuitBreakerFactoryResolverProviderSettings<
    TAdapters extends string = string,
> = EnhancerSetting<CircuitBreakerFactoryResolver<TAdapters>> &
    Omit<CircuitBreakerFactoryResolverSettings<TAdapters>, "adapters"> & {
        /**
         * Named registry of circuit-breaker adapter tokens.
         */
        adapters: CircuitBreakerAdapterTokens<TAdapters>;
    };

/**
 * The tokens exposed by {@link circuitBreakerFactoryResolverProvider}.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker"`
 * @group Derivables
 */
export type CircuitBreakerFactoryResolverExports<
    TAdapters extends string = string,
> = {
    circuitBreakerFactoryResolver: CircuitBreakerFactoryResolver<TAdapters>;
};

/**
 * Creates a provider factory that registers a
 * {@link CircuitBreakerFactoryResolver}.
 *
 * The resolver is initialized automatically after the container is
 * initialized.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the
 * `circuitBreakerFactoryResolver` token.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker"`
 * @group Derivables
 */
export function circuitBreakerFactoryResolverProvider<
    TAdapters extends string = string,
>(
    settings: CircuitBreakerFactoryResolverProviderSettings<TAdapters>,
): ProviderFactory<CircuitBreakerFactoryResolverExports<TAdapters>> {
    const { adapters, enhance, ...rest } = settings;
    return (container) => {
        return {
            circuitBreakerFactoryResolver: container.registerFactory({
                label: CircuitBreakerFactoryResolver.name,
                enhance,
                deps: adapters,
                factory: (deps) => {
                    return new CircuitBreakerFactoryResolver<TAdapters>({
                        ...rest,
                        adapters: deps,
                    });
                },
                onAfterInit: (resolver) => {
                    resolver.init();
                },
            }),
        };
    };
}
