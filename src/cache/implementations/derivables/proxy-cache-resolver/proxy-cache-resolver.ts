/**
 * @module Cache
 */

import { ProxyCache } from "@/cache/implementations/derivables/proxy-cache-resolver/proxy-cache.js";

import type { StandardSchemaV1 } from "@standard-schema/spec";

import type {
    CacheSchemaSettings,
    CacheToken,
    GetOrPutSettings,
    ICache,
    ICacheBase,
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
 * @template TSchema - The type of values cached.
 *
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export class ProxyCacheResolver<
    TAdapters extends string = string,
    TSchema = unknown,
> implements ICacheResolver<TAdapters, TSchema> {
    readonly #settings: ProxyCacheResolverSettings<TAdapters, TSchema>;

    constructor(settings: ProxyCacheResolverSettings<TAdapters, TSchema>) {
        this.#settings = settings;
    }

    use(adapterName?: TAdapters): ICache<TSchema> {
        return new ProxyCache(this.#settings, adapterName);
    }

    get<TType extends TSchema>(key: CacheToken<TType>): Promise<TType | null> {
        return this.use().get(key);
    }

    getOrFail<TType extends TSchema>(key: CacheToken<TType>): Promise<TType> {
        return this.use().getOrFail(key);
    }

    getOr<TType extends TSchema>(
        key: CacheToken<TType>,
        defaultValue: AsyncLazyable<TType>,
    ): Promise<TType> {
        return this.use().getOr(key, defaultValue);
    }

    exists(key: string): Promise<boolean> {
        return this.use().exists(key);
    }

    missing(key: string): Promise<boolean> {
        return this.use().missing(key);
    }

    put<TType extends TSchema>(
        key: CacheToken<TType>,
        value: TType,
        ttl?: ITimeSpan | null,
    ): Promise<void> {
        return this.use().put(key, value, ttl);
    }

    getOrPut<TType extends TSchema>(
        key: CacheToken<TType>,
        defaultValue: AsyncLazyable<TType>,
        settings?: GetOrPutSettings,
    ): Promise<TType> {
        return this.use().getOrPut(key, defaultValue, settings);
    }

    getAndRemove<TType extends TSchema>(
        key: CacheToken<TType>,
    ): Promise<TType | null> {
        return this.use().getAndRemove(key);
    }

    removeMany(keys: OneOrMore<string>): Promise<void> {
        return this.use().removeMany(keys);
    }

    clear(): Promise<void> {
        return this.use().clear();
    }

    withSchema<TSchema_>(
        schema: StandardSchemaV1<TSchema_>,
        settings?: CacheSchemaSettings,
    ): ICacheBase<TSchema_> {
        return this.use().withSchema(schema, settings);
    }
}
