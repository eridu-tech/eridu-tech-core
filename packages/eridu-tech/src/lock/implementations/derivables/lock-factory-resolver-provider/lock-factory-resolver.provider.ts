/**
 * @module Lock
 */

import { LockFactoryResolver } from "@/lock/implementations/derivables/lock-factory-resolver/_module.js";

import type { DiToken, EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { ILockAdapter } from "@/lock/contracts/_module-exports.js";
import type { LockFactoryResolverSettings } from "@/lock/implementations/derivables/lock-factory-resolver/_module.js";

/**
 * Named registry of lock adapter tokens.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/lock"`
 * @group Derivables
 */
export type LockAdapterTokens<TAdapters extends string = string> = Partial<
    Record<TAdapters, DiToken<ILockAdapter>>
>;

/**
 * Settings for {@link lockFactoryResolverProvider}.
 *
 * Every adapter is a DI token resolved from the container.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/lock"`
 * @group Derivables
 */
export type LockFactoryResolverProviderSettings<TAdapters extends string = string> =
    EnhancerSetting<LockFactoryResolver<TAdapters>> &
        Omit<LockFactoryResolverSettings<TAdapters>, "adapters"> & {
            /**
             * Named registry of lock adapter tokens.
             */
            adapters: LockAdapterTokens<TAdapters>;
        };

/**
 * The tokens exposed by {@link lockFactoryResolverProvider}.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/lock"`
 * @group Derivables
 */
export type LockFactoryResolverExports<TAdapters extends string = string> = {
    lockFactoryResolver: LockFactoryResolver<TAdapters>;
};

/**
 * Creates a provider factory that registers a {@link LockFactoryResolver}.
 *
 * The resolver is initialized automatically after the container is
 * initialized.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `lockFactoryResolver` token.
 *
 * IMPORT_PATH: `"eridu-tech/lock"`
 * @group Derivables
 */
export function lockFactoryResolverProvider<TAdapters extends string = string>(
    settings: LockFactoryResolverProviderSettings<TAdapters>,
): ProviderFactory<LockFactoryResolverExports<TAdapters>> {
    const { adapters, enhance, ...rest } = settings;
    return (container) => {
        return {
            lockFactoryResolver: container.registerFactory({
                label: LockFactoryResolver.name,
                enhance,
                deps: adapters,
                factory: (deps) => {
                    return new LockFactoryResolver<TAdapters>({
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
