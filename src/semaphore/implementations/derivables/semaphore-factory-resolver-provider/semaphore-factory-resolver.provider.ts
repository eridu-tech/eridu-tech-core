/**
 * @module Semaphore
 */

import { SemaphoreFactoryResolver } from "@/semaphore/implementations/derivables/semaphore-factory-resolver/_module.js";

import type {
    DiToken,
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { ISemaphoreAdapter } from "@/semaphore/contracts/_module-exports.js";
import type { SemaphoreFactoryResolverSettings } from "@/semaphore/implementations/derivables/semaphore-factory-resolver/_module.js";

/**
 * Named registry of semaphore adapter tokens.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore"`
 * @group Derivables
 */
export type SemaphoreAdapterTokens<TAdapters extends string = string> = Partial<
    Record<TAdapters, DiToken<ISemaphoreAdapter>>
>;

/**
 * Settings for {@link semaphoreFactoryResolverProvider}.
 *
 * Every adapter is a DI token resolved from the container.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore"`
 * @group Derivables
 */
export type SemaphoreFactoryResolverProviderSettings<
    TAdapters extends string = string,
> = EnhancerSetting<SemaphoreFactoryResolver<TAdapters>> &
    Omit<SemaphoreFactoryResolverSettings<TAdapters>, "adapters"> & {
        /**
         * Named registry of semaphore adapter tokens.
         */
        adapters: SemaphoreAdapterTokens<TAdapters>;
    };

/**
 * The tokens exposed by {@link semaphoreFactoryResolverProvider}.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore"`
 * @group Derivables
 */
export type SemaphoreFactoryResolverExports<TAdapters extends string = string> =
    {
        semaphoreFactoryResolver: SemaphoreFactoryResolver<TAdapters>;
    };

/**
 * Creates a provider factory that registers a
 * {@link SemaphoreFactoryResolver}.
 *
 * The resolver is initialized automatically after the container is
 * initialized.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `semaphoreFactoryResolver` token.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore"`
 * @group Derivables
 */
export function semaphoreFactoryResolverProvider<
    TAdapters extends string = string,
>(
    settings: SemaphoreFactoryResolverProviderSettings<TAdapters>,
): ProviderFactory<SemaphoreFactoryResolverExports<TAdapters>> {
    const { adapters, enhance, ...rest } = settings;
    return (container) => {
        return {
            semaphoreFactoryResolver: container.registerFactory({
                label: SemaphoreFactoryResolver.name,
                enhance,
                deps: adapters,
                factory: (deps) => {
                    return new SemaphoreFactoryResolver<TAdapters>({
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
