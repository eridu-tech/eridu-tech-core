/**
 * @module Cache
 */

import { ProxyCache } from "@/cache/implementations/derivables/proxy-cache-resolver/proxy-cache.js";

import type { ICacheResolver } from "@/cache/contracts/cache-resolver.contract.js";
import type { ICache } from "@/cache/contracts/cache.contract.js";
import type { ITimeSpan } from "@/time-span/contracts/time-span.contract.js";
import type {
    AsyncLazyable,
    NoneFunc,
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
export type ProxyCacheResolverSettings<
    TAdapters extends string = string,
    TType = unknown,
> = ProxyResolverSettings<ICacheResolver<TAdapters, TType>>;

/**
 * An {@link ICacheResolver} and {@link ICache} that delegate to a cache
 * resolver resolved through the `get` callback.
 *
 * This class can be used as a container proxy.
 *
 * `use()` returns a lightweight {@link ICache} that resolves the resolver on
 * each call.
 *
 * @template TAdapters - Union type of the registered adapter names.
 * @template TType - The type of values cached.
 *
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export class ProxyCacheResolver<
    TAdapters extends string = string,
    TType = unknown,
>
    implements ICache<TType>, ICacheResolver<TAdapters, TType>
{
    readonly #settings: ProxyCacheResolverSettings<TAdapters, TType>;

    constructor(settings: ProxyCacheResolverSettings<TAdapters, TType>) {
        this.#settings = settings;
    }

    use(adapterName?: TAdapters): ICache<TType> {
        return new ProxyCache(this.#settings, adapterName);
    }

    exists(key: string): Promise<boolean> {
        return this.use().exists(key);
    }

    missing(key: string): Promise<boolean> {
        return this.use().missing(key);
    }

    get(key: string): Promise<TType | null> {
        return this.use().get(key);
    }

    getOrFail(key: string): Promise<TType> {
        return this.use().getOrFail(key);
    }

    getOr(
        key: string,
        defaultValue: AsyncLazyable<NoneFunc<TType>>,
    ): Promise<TType> {
        return this.use().getOr(key, defaultValue);
    }

    getAndRemove(key: string): Promise<TType | null> {
        return this.use().getAndRemove(key);
    }

    getOrAdd(
        key: string,
        valueToAdd: AsyncLazyable<TType>,
        ttl?: ITimeSpan | null,
    ): Promise<TType> {
        return this.use().getOrAdd(key, valueToAdd, ttl);
    }

    add(key: string, value: TType, ttl?: ITimeSpan): Promise<boolean> {
        return this.use().add(key, value, ttl);
    }

    addOrFail(key: string, value: TType, ttl?: ITimeSpan): Promise<void> {
        return this.use().addOrFail(key, value, ttl);
    }

    put(key: string, value: TType, ttl?: ITimeSpan): Promise<boolean> {
        return this.use().put(key, value, ttl);
    }

    update(key: string, value: TType): Promise<boolean> {
        return this.use().update(key, value);
    }

    updateOrFail(key: string, value: TType): Promise<void> {
        return this.use().updateOrFail(key, value);
    }

    increment(key: string, value?: Extract<TType, number>): Promise<boolean> {
        return this.use().increment(key, value);
    }

    incrementOrFail(
        key: string,
        value?: Extract<TType, number>,
    ): Promise<void> {
        return this.use().incrementOrFail(key, value);
    }

    decrement(key: string, value?: Extract<TType, number>): Promise<boolean> {
        return this.use().decrement(key, value);
    }

    decrementOrFail(
        key: string,
        value?: Extract<TType, number>,
    ): Promise<void> {
        return this.use().decrementOrFail(key, value);
    }

    remove(key: string): Promise<boolean> {
        return this.use().remove(key);
    }

    removeOrFail(key: string): Promise<void> {
        return this.use().removeOrFail(key);
    }

    removeMany(keys: Array<string>): Promise<boolean> {
        return this.use().removeMany(keys);
    }

    clear(): Promise<void> {
        return this.use().clear();
    }
}
