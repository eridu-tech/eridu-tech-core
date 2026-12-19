/**
 * @module Cache
 */

import type {
    CacheTokenAware,
    GetOrPutSettings,
    ICache,
} from "@/cache/contracts/_module-exports.js";
import type { ProxyCacheResolverSettings } from "@/cache/implementations/derivables/proxy-cache-resolver/proxy-cache-resolver.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { AsyncLazyable, OneOrMore } from "@/utilities/_module-exports.js";

/**
 * Cache bound to an adapter name that resolves the current `ICacheResolver`
 * from the settings callback on every operation.
 *
 * @internal
 */
export class ProxyCache<TAdapters extends string = string> implements ICache {
    readonly #settings: ProxyCacheResolverSettings<TAdapters>;
    readonly #adapterName: TAdapters | undefined;

    constructor(
        settings: ProxyCacheResolverSettings<TAdapters>,
        adapterName: TAdapters | undefined,
    ) {
        this.#settings = settings;
        this.#adapterName = adapterName;
    }

    #getCache(): ICache {
        const cacheResolver = this.#settings.get();
        return cacheResolver.use(this.#adapterName);
    }

    get<TType>(key: CacheTokenAware<TType>): Promise<TType | null> {
        return this.#getCache().get(key);
    }

    getOrFail<TType>(key: CacheTokenAware<TType>): Promise<TType> {
        return this.#getCache().getOrFail(key);
    }

    getOr<TType>(
        key: CacheTokenAware<TType>,
        defaultValue: AsyncLazyable<TType>,
    ): Promise<TType> {
        return this.#getCache().getOr(key, defaultValue);
    }

    exists(key: CacheTokenAware): Promise<boolean> {
        return this.#getCache().exists(key);
    }

    missing(key: CacheTokenAware): Promise<boolean> {
        return this.#getCache().missing(key);
    }

    put<TType>(
        key: CacheTokenAware<TType>,
        value: TType,
        ttl?: ITimeSpan | null,
    ): Promise<void> {
        return this.#getCache().put(key, value, ttl);
    }

    getOrPut<TType>(
        key: CacheTokenAware<TType>,
        defaultValue: AsyncLazyable<TType>,
        settings?: GetOrPutSettings,
    ): Promise<TType> {
        return this.#getCache().getOrPut(key, defaultValue, settings);
    }

    getAndRemove<TType>(key: CacheTokenAware<TType>): Promise<TType | null> {
        return this.#getCache().getAndRemove(key);
    }

    removeMany(keys: OneOrMore<CacheTokenAware<string>>): Promise<void> {
        return this.#getCache().removeMany(keys);
    }

    clear(): Promise<void> {
        return this.#getCache().clear();
    }
}
