import { SharedLockFactoryResolver } from "@/shared-lock/impl/core/shared-lock-factory-resolver/_module.js";

import type { DiToken, EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { ISharedLockAdapter } from "@/shared-lock/contracts/_module-exports.js";
import type { SharedLockFactoryResolverSettings } from "@/shared-lock/impl/core/shared-lock-factory-resolver/_module.js";

/**
 * Named registry of shared-lock adapter tokens.
 *
 * @typeParam TAdapters - The adapter aliases.
 */
export type SharedLockAdapterTokens<TAdapters extends string = string> = Partial<
    Record<TAdapters, DiToken<ISharedLockAdapter>>
>;

/**
 * Settings for {@link sharedLockFactoryResolverProvider}.
 *
 * Every adapter is a DI token resolved from the container.
 *
 * @typeParam TAdapters - The adapter aliases.
 */
export type SharedLockFactoryResolverProviderSettings<TAdapters extends string = string> =
    EnhancerSetting<SharedLockFactoryResolver<TAdapters>> &
        Omit<SharedLockFactoryResolverSettings<TAdapters>, "adapters"> & {
            /**
             * Named registry of shared-lock adapter tokens.
             */
            adapters: SharedLockAdapterTokens<TAdapters>;
        };

/**
 * The tokens exposed by {@link sharedLockFactoryResolverProvider}.
 *
 * @typeParam TAdapters - The adapter aliases.
 */
export type SharedLockFactoryResolverExports<TAdapters extends string = string> = {
    /**
     * The registered {@link SharedLockFactoryResolver} instance.
     */
    sharedLockFactoryResolver: SharedLockFactoryResolver<TAdapters>;
};

/**
 * Creates a provider factory that registers a
 * {@link SharedLockFactoryResolver}.
 *
 * The resolver is initialized automatically after the container is
 * initialized.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `sharedLockFactoryResolver` token.
 */
export function sharedLockFactoryResolverProvider<TAdapters extends string = string>(
    settings: SharedLockFactoryResolverProviderSettings<TAdapters>,
): ProviderFactory<SharedLockFactoryResolverExports<TAdapters>> {
    const { adapters, enhance, ...rest } = settings;
    return (container) => {
        return {
            sharedLockFactoryResolver: container.registerFactory({
                label: SharedLockFactoryResolver.name,
                enhance,
                deps: adapters,
                factory: (deps) => {
                    return new SharedLockFactoryResolver<TAdapters>({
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
