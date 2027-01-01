import { SessionResolver } from "@/session/impl/core/session-resolver/_module.js";

import type { DiToken, EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { ISessionAdapter } from "@/session/contracts/_module-exports.js";
import type { SessionResolverSettings } from "@/session/impl/core/session-resolver/_module.js";

/**
 * Named registry of session adapter tokens.
 *
 * @typeParam TAdapters - The adapter aliases.
 */
export type SessionAdapterTokens<TAdapters extends string = string> = Partial<
    Record<TAdapters, DiToken<ISessionAdapter>>
>;

/**
 * Settings for {@link sessionResolverProvider}.
 *
 * Every adapter is a DI token resolved from the container.
 *
 * @typeParam TAdapters - The adapter aliases.
 */
export type SessionResolverProviderSettings<TAdapters extends string = string> = EnhancerSetting<
    SessionResolver<TAdapters>
> &
    Omit<SessionResolverSettings<TAdapters>, "adapters"> & {
        /**
         * Named registry of session adapter tokens.
         */
        adapters: SessionAdapterTokens<TAdapters>;
    };

/**
 * The tokens exposed by {@link sessionResolverProvider}.
 *
 * @typeParam TAdapters - The adapter aliases.
 */
export type SessionResolverExports<TAdapters extends string = string> = {
    /**
     * The session resolver registered by {@link sessionResolverProvider}.
     */
    sessionResolver: SessionResolver<TAdapters>;
};

/**
 * Creates a provider factory that registers a {@link SessionResolver}.
 *
 * The resolver is initialized automatically after the container is
 * initialized.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `sessionResolver` token.
 */
export function sessionResolverProvider<TAdapters extends string = string>(
    settings: SessionResolverProviderSettings<TAdapters>,
): ProviderFactory<SessionResolverExports<TAdapters>> {
    const { adapters, enhance, ...rest } = settings;
    return (container) => {
        return {
            sessionResolver: container.registerFactory({
                label: SessionResolver.name,
                enhance,
                deps: adapters,
                factory: (deps) => {
                    return new SessionResolver<TAdapters>({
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
