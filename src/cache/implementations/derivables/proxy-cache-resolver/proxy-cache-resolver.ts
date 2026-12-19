/**
 * @module Cache
 */

import { ProxyCache } from "@/cache/implementations/derivables/proxy-cache-resolver/proxy-cache.js";

import type {
    CacheTokenAware,
    GetOrPutSettings,
    ICache,
    ICacheResolver,
} from "@/cache/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type {
    AsyncLazyable,
    OneOrMore,
    ProxyResolverSettings,
} from "@/utilities/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyCacheResolver}.
 *
 * `get` is invoked to obtain the underlying resolver on every operation.
 *
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export type ProxyCacheResolverSettings<TAdapters extends string = string> =
    ProxyResolverSettings<ICacheResolver<TAdapters>>;

/**
 * An {@link ICacheResolver} and {@link ICache} that delegate to a cache
 * resolver resolved through the `get` callback.
 *
 * This class can be used as a container proxy.
 *
 * `use()` returns a lightweight {@link ICache} that resolves the resolver on
 * each call.
 *
 * @typeParam TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export class ProxyCacheResolver<
    TAdapters extends string = string,
> implements ICacheResolver<TAdapters> {
    readonly #settings: ProxyCacheResolverSettings<TAdapters>;

    constructor(settings: ProxyCacheResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    use(adapterName?: TAdapters): ICache {
        return new ProxyCache(this.#settings, adapterName);
    }

    get<TType>(key: CacheTokenAware<TType>): Promise<TType | null> {
        return this.use().get(key);
    }

    getOrFail<TType>(key: CacheTokenAware<TType>): Promise<TType> {
        return this.use().getOrFail(key);
    }

    getOr<TType>(
        key: CacheTokenAware<TType>,
        defaultValue: AsyncLazyable<TType>,
    ): Promise<TType> {
        return this.use().getOr(key, defaultValue);
    }

    exists(key: CacheTokenAware): Promise<boolean> {
        return this.use().exists(key);
    }

    missing(key: CacheTokenAware): Promise<boolean> {
        return this.use().missing(key);
    }

    put<TType>(
        key: CacheTokenAware<TType>,
        value: TType,
        ttl?: ITimeSpan | null,
    ): Promise<void> {
        return this.use().put(key, value, ttl);
    }

    getOrPut<TType>(
        key: CacheTokenAware<TType>,
        defaultValue: AsyncLazyable<TType>,
        settings?: GetOrPutSettings,
    ): Promise<TType> {
        return this.use().getOrPut(key, defaultValue, settings);
    }

    getAndRemove<TType>(key: CacheTokenAware<TType>): Promise<TType | null> {
        return this.use().getAndRemove(key);
    }

    removeMany(keys: OneOrMore<CacheTokenAware<string>>): Promise<void> {
        return this.use().removeMany(keys);
    }

    clear(): Promise<void> {
        return this.use().clear();
    }
}
