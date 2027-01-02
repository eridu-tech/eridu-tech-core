import { OttResolver } from "@/ott/impl/core/ott-resolver/_module.js";

import type { DiToken, EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { IOttAdapter } from "@/ott/contracts/_module-exports.js";
import type { OttResolverSettings } from "@/ott/impl/core/ott-resolver/_module.js";

/**
 * Named registry of ott adapter tokens.
 *
 * @typeParam TAdapters - The adapter aliases.
 */
export type OttAdapterTokens<TAdapters extends string = string> = Partial<
    Record<TAdapters, DiToken<IOttAdapter>>
>;

/**
 * Settings for {@link ottResolverProvider}.
 *
 * Every adapter is a DI token resolved from the container.
 *
 * @typeParam TAdapters - The adapter aliases.
 */
export type OttResolverProviderSettings<TAdapters extends string = string> = EnhancerSetting<
    OttResolver<TAdapters>
> &
    Omit<OttResolverSettings<TAdapters>, "adapters"> & {
        /**
         * Named registry of ott adapter tokens.
         */
        adapters: OttAdapterTokens<TAdapters>;
    };

/**
 * The tokens exposed by {@link ottResolverProvider}.
 *
 * @typeParam TAdapters - The adapter aliases.
 */
export type OttResolverExports<TAdapters extends string = string> = {
    /**
     * The ott resolver registered by {@link ottResolverProvider}.
     */
    ottResolver: OttResolver<TAdapters>;
};

/**
 * Creates a provider factory that registers an {@link OttResolver}.
 *
 * The resolver is initialized automatically after the container is
 * initialized.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `ottResolver` token.
 */
export function ottResolverProvider<TAdapters extends string = string>(
    settings: OttResolverProviderSettings<TAdapters>,
): ProviderFactory<OttResolverExports<TAdapters>> {
    const { adapters, enhance, ...rest } = settings;
    return (container) => {
        return {
            ottResolver: container.registerFactory({
                label: OttResolver.name,
                enhance,
                deps: adapters,
                factory: (deps) => {
                    return new OttResolver<TAdapters>({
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
