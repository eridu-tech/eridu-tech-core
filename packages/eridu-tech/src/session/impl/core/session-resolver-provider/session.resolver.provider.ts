import { CacheSessionAdapter } from "@/session/impl/adapters/cache-session-adapter/_module-exports.js";
import { SessionResolver } from "@/session/impl/core/session-resolver/_module.js";

import type { ICacheAdapter } from "@/cache/contracts/_module-exports.js";
import type { DiToken, EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { ISessionAdapter, SessionData } from "@/session/contracts/_module-exports.js";
import type {
    SessionAdapters,
    SessionResolverSettings,
} from "@/session/impl/core/session-resolver/_module.js";

/**
 * Named registry of session adapter tokens.
 *
 * A token can resolve to a session adapter or a cache adapter.
 *
 * @typeParam TAdapters - The adapter aliases.
 */
export type SessionAdapterTokens<TAdapters extends string = string> = Partial<
    Record<TAdapters, DiToken<ICacheAdapter | ISessionAdapter>>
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
         * Named registry of session adapter tokens. Each token can resolve to a
         * session adapter or a cache adapter.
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
 * @internal
 */
function isSessionAdapter(adapter: ICacheAdapter | ISessionAdapter): adapter is ISessionAdapter {
    return "remove" in adapter && typeof adapter.remove === "function";
}

/**
 * @internal
 */
function toSessionAdapters<TAdapters extends string>(
    adapters: Partial<Record<TAdapters, ICacheAdapter | ISessionAdapter>>,
): SessionAdapters<TAdapters> {
    const sessionAdapters = {} as SessionAdapters<TAdapters>;
    for (const adapterName of Object.keys(adapters) as Array<TAdapters>) {
        const adapter = adapters[adapterName];
        if (adapter === undefined) {
            continue;
        }
        if (isSessionAdapter(adapter)) {
            sessionAdapters[adapterName] = adapter;
        } else {
            sessionAdapters[adapterName] = new CacheSessionAdapter({
                adapter: adapter as ICacheAdapter<SessionData | string>,
            });
        }
    }
    return sessionAdapters;
}

/**
 * Creates a provider factory that registers a {@link SessionResolver}.
 *
 * Cache adapters are wrapped in a {@link CacheSessionAdapter}. The resolver is
 * initialized automatically after the container is initialized.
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
                        adapters: toSessionAdapters<TAdapters>(deps),
                    });
                },
                onAfterInit: (resolver) => {
                    resolver.init();
                },
            }),
        };
    };
}
