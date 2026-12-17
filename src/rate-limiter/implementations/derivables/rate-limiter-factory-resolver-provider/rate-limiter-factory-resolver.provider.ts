/**
 * @module RateLimiter
 */

import { RateLimiterFactoryResolver } from "@/rate-limiter/implementations/derivables/rate-limiter-factory-resolver/_module.js";

import type {
    DiToken,
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { IRateLimiterAdapter } from "@/rate-limiter/contracts/_module-exports.js";
import type { RateLimiterFactoryResolverSettings } from "@/rate-limiter/implementations/derivables/rate-limiter-factory-resolver/_module.js";

/**
 * Named registry of rate-limiter adapter tokens.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter"`
 * @group Derivables
 */
export type RateLimiterAdapterTokens<TAdapters extends string = string> =
    Partial<Record<TAdapters, DiToken<IRateLimiterAdapter>>>;

/**
 * Settings for {@link rateLimiterFactoryResolverProvider}.
 *
 * Every adapter is a DI token resolved from the container.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter"`
 * @group Derivables
 */
export type RateLimiterFactoryResolverProviderSettings<
    TAdapters extends string = string,
> = EnhancerSetting<RateLimiterFactoryResolver<TAdapters>> &
    Omit<RateLimiterFactoryResolverSettings<TAdapters>, "adapters"> & {
        /**
         * Named registry of rate-limiter adapter tokens.
         */
        adapters: RateLimiterAdapterTokens<TAdapters>;
    };

/**
 * The tokens exposed by {@link rateLimiterFactoryResolverProvider}.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter"`
 * @group Derivables
 */
export type RateLimiterFactoryResolverExports<
    TAdapters extends string = string,
> = {
    rateLimiterFactoryResolver: RateLimiterFactoryResolver<TAdapters>;
};

/**
 * Creates a provider factory that registers a
 * {@link RateLimiterFactoryResolver}.
 *
 * The resolver is initialized automatically after the container is
 * initialized.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `rateLimiterFactoryResolver` token.
 *
 * IMPORT_PATH: `"eridu-tech/rate-limiter"`
 * @group Derivables
 */
export function rateLimiterFactoryResolverProvider<
    TAdapters extends string = string,
>(
    settings: RateLimiterFactoryResolverProviderSettings<TAdapters>,
): ProviderFactory<RateLimiterFactoryResolverExports<TAdapters>> {
    const { adapters, enhance, ...rest } = settings;
    return (container) => {
        return {
            rateLimiterFactoryResolver: container.registerFactory({
                label: RateLimiterFactoryResolver.name,
                enhance,
                deps: adapters,
                factory: (deps) => {
                    return new RateLimiterFactoryResolver<TAdapters>({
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
