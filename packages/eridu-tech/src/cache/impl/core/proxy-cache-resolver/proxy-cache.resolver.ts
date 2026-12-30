import { ProxyCache } from "@/cache/impl/core/proxy-cache-resolver/proxy-cache.js";

import type {
    CacheToken,
    GetOrPutSettings,
    ICache,
    ICacheResolver,
} from "@/cache/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { ProxyResolverSettings } from "@/utilities/contracts/_module-exports.js";
import type { AsyncLazyable, OneOrMore } from "@/utilities/impl/core/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyCacheResolver}.
 *
 * `get` is invoked to obtain the underlying resolver on every operation.
 */
export type ProxyCacheResolverSettings<TAdapters extends string = string> = ProxyResolverSettings<
    ICacheResolver<TAdapters>
>;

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

    get<TType>(key: CacheToken<TType>): Promise<TType | null> {
        return this.use().get(key);
    }

    getOrFail<TType>(key: CacheToken<TType>): Promise<TType> {
        return this.use().getOrFail(key);
    }

    getOr<TType>(key: CacheToken<TType>, defaultValue: AsyncLazyable<TType>): Promise<TType> {
        return this.use().getOr(key, defaultValue);
    }

    exists(key: CacheToken): Promise<boolean> {
        return this.use().exists(key);
    }

    missing(key: CacheToken): Promise<boolean> {
        return this.use().missing(key);
    }

    put<TType>(key: CacheToken<TType>, value: TType, ttl?: ITimeSpan | null): Promise<void> {
        return this.use().put(key, value, ttl);
    }

    getOrPut<TType>(
        key: CacheToken<TType>,
        defaultValue: AsyncLazyable<TType>,
        settings?: GetOrPutSettings,
    ): Promise<TType> {
        return this.use().getOrPut(key, defaultValue, settings);
    }

    getAndRemove<TType>(key: CacheToken<TType>): Promise<TType | null> {
        return this.use().getAndRemove(key);
    }

    removeMany(keys: OneOrMore<CacheToken<string>>): Promise<void> {
        return this.use().removeMany(keys);
    }

    clear(): Promise<void> {
        return this.use().clear();
    }
}
