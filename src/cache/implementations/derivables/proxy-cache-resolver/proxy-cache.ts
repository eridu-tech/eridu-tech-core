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
 * @internal
 */
export class ProxyCache<
    TAdapters extends string = string,
    TSchema = unknown,
> implements ICache<TSchema> {
    readonly #settings: ProxyCacheResolverSettings<TAdapters, TSchema>;
    readonly #adapterName: TAdapters | undefined;

    constructor(
        settings: ProxyCacheResolverSettings<TAdapters, TSchema>,
        adapterName: TAdapters | undefined,
    ) {
        this.#settings = settings;
        this.#adapterName = adapterName;
    }

    #getCache(): ICache<TSchema> {
        const cacheResolver = this.#settings.get();
        return cacheResolver.use(this.#adapterName);
    }

    get<TType extends TSchema>(
        key: CacheTokenAware<TType>,
    ): Promise<TType | null> {
        return this.#getCache().get(key);
    }

    getOrFail<TType extends TSchema>(
        key: CacheTokenAware<TType>,
    ): Promise<TType> {
        return this.#getCache().getOrFail(key);
    }

    getOr<TType extends TSchema>(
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

    put<TType extends TSchema>(
        key: CacheTokenAware<TType>,
        value: TType,
        ttl?: ITimeSpan | null,
    ): Promise<void> {
        return this.#getCache().put(key, value, ttl);
    }

    getOrPut<TType extends TSchema>(
        key: CacheTokenAware<TType>,
        defaultValue: AsyncLazyable<TType>,
        settings?: GetOrPutSettings,
    ): Promise<TType> {
        return this.#getCache().getOrPut(key, defaultValue, settings);
    }

    getAndRemove<TType extends TSchema>(
        key: CacheTokenAware<TType>,
    ): Promise<TType | null> {
        return this.#getCache().getAndRemove(key);
    }

    removeMany(keys: OneOrMore<CacheTokenAware<string>>): Promise<void> {
        return this.#getCache().removeMany(keys);
    }

    clear(): Promise<void> {
        return this.#getCache().clear();
    }
}
