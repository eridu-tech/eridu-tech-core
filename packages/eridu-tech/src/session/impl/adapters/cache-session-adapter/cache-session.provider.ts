import { CacheSessionAdapter } from "@/session/impl/adapters/cache-session-adapter/cache-session.adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { CacheSessionAdapterSettings } from "@/session/impl/adapters/cache-session-adapter/cache-session.adapter.js";

/**
 * Settings for {@link cacheSessionProvider}.
 */
export type CacheSessionProviderSettings = EnhancerSetting<CacheSessionAdapter> &
    ToTokenDeps<Pick<CacheSessionAdapterSettings, "adapter">>;

/**
 * The tokens exposed by {@link cacheSessionProvider}.
 */
export type CacheSessionExports = {
    /**
     * The session adapter instance registered by {@link cacheSessionProvider}.
     */
    cacheSession: CacheSessionAdapter;
};

/**
 * Creates a provider factory that registers a {@link CacheSessionAdapter}.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `cacheSession` token.
 */
export function cacheSessionProvider(
    settings: CacheSessionProviderSettings,
): ProviderFactory<CacheSessionExports> {
    const { adapter, enhance } = settings;
    return (container) => {
        return {
            cacheSession: container.registerFactory({
                label: CacheSessionAdapter.name,
                enhance,
                deps: {
                    adapter,
                },
                factory: (deps) => {
                    return new CacheSessionAdapter({
                        adapter: deps.adapter,
                    });
                },
            }),
        };
    };
}
