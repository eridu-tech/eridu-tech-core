/**
 * @module Cache
 */

import { CacheResolver } from "@/cache/implementations/derivables/cache-resolver/_module.js";

import type { ICacheAdapter } from "@/cache/contracts/_module-exports.js";
import type { CacheResolverSettings } from "@/cache/implementations/derivables/cache-resolver/_module.js";
import type {
    DiToken,
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";

/**
 * Named registry of cache adapter tokens.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @typeParam TType - The type of the cached values.
 *
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export type CacheAdapterTokens<
    TAdapters extends string = string,
    TType = unknown,
> = Partial<Record<TAdapters, DiToken<ICacheAdapter<TType>>>>;

/**
 * Settings for {@link cacheResolverProvider}.
 *
 * Every adapter is a DI token resolved from the container.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @typeParam TType - The type of the cached values.
 *
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export type CacheResolverProviderSettings<
    TAdapters extends string = string,
    TType = unknown,
> = EnhancerSetting<CacheResolver<TAdapters, TType>> &
    Omit<CacheResolverSettings<TAdapters, TType>, "adapters"> & {
        /**
         * Named registry of cache adapter tokens.
         */
        adapters: CacheAdapterTokens<TAdapters, TType>;
    };

/**
 * The tokens exposed by {@link cacheResolverProvider}.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @typeParam TType - The type of the cached values.
 *
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export type CacheResolverExports<
    TAdapters extends string = string,
    TType = unknown,
> = {
    cacheResolver: CacheResolver<TAdapters, TType>;
};

/**
 * Creates a provider factory that registers a {@link CacheResolver}.
 *
 * The resolver is initialized automatically after the container is
 * initialized.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @typeParam TType - The type of the cached values.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `cacheResolver` token.
 *
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export function cacheResolverProvider<
    TAdapters extends string = string,
    TType = unknown,
>(
    settings: CacheResolverProviderSettings<TAdapters, TType>,
): ProviderFactory<CacheResolverExports<TAdapters, TType>> {
    const { adapters, enhance, ...rest } = settings;
    return (container) => {
        return {
            cacheResolver: container.registerFactory({
                label: CacheResolver.name,
                enhance,
                deps: adapters,
                factory: (deps) => {
                    return new CacheResolver<TAdapters, TType>({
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
