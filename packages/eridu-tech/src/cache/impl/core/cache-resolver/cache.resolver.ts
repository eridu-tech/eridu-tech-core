/**
 * @module Cache
 */

import { Cache } from "@/cache/impl/core/cache/_module.js";
import {
    DefaultAdapterNotDefinedError,
    UnregisteredAdapterError,
} from "@/utilities/impl/core/_module-exports.js";

import type {
    CacheTokenAware,
    GetOrPutSettings,
    ICache,
    ICacheAdapter,
    ICacheResolver,
} from "@/cache/contracts/_module-exports.js";
import type { CacheSettingsBase } from "@/cache/impl/core/cache/_module.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { IInitizable } from "@/utilities/contracts/_module-exports.js";
import type { AsyncLazyable, OneOrMore } from "@/utilities/impl/core/_module-exports.js";

/**
 * Named registry of cache adapters.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @typeParam TType - The type of the cached values.
 *
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export type CacheAdapters<TAdapters extends string = string, TType = unknown> = Partial<
    Record<TAdapters, ICacheAdapter<TType>>
>;

/**
 * Settings for `CacheResolver`.
 * Registers named cache adapters and optionally designates a default.
 *
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export type CacheResolverSettings<
    TAdapters extends string = string,
    TType = unknown,
> = CacheSettingsBase & {
    /**
     * Named registry of cache adapters. Each key is an adapter alias and the corresponding value is the adapter instance.
     */
    adapters: CacheAdapters<TAdapters, TType>;

    /**
     * The alias of the adapter used when none is explicitly specified.
     * Must be a key in `adapters`; when omitted, calling `use()` without a
     * name throws `DefaultAdapterNotDefinedError`.
     */
    defaultAdapter?: NoInfer<TAdapters>;
};

/**
 * Cache resolver that creates one `Cache` per registered adapter during
 * `init()` and delegates cache operations to the default adapter.
 *
 * Call `init()` before `use()` or any cache method.
 *
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export class CacheResolver<TAdapters extends string = string, TType = unknown>
    implements ICacheResolver<TAdapters>, IInitizable
{
    readonly #settings: CacheResolverSettings<TAdapters, TType>;

    constructor(settings: CacheResolverSettings<TAdapters, TType>) {
        this.#settings = settings;
    }

    readonly #factories = {} as Partial<Record<TAdapters, Cache>>;

    /**
     * Creates a `Cache` instance for each registered adapter.
     */
    init(): void {
        const { adapters, ...rest } = this.#settings;
        for (const adapterName in adapters) {
            const adapter = this.#settings.adapters[adapterName];
            if (adapter === undefined) {
                continue;
            }
            const factory = new Cache({
                ...rest,
                adapter,
            });
            this.#factories[adapterName] = factory;
        }
    }

    use(adapterName: TAdapters | undefined = this.#settings.defaultAdapter): ICache {
        if (adapterName === undefined) {
            throw DefaultAdapterNotDefinedError.create(
                Cache.name,
                Object.keys(this.#settings.adapters),
            );
        }
        const cache = this.#factories[adapterName];
        if (cache === undefined) {
            throw UnregisteredAdapterError.create(
                adapterName,
                Object.keys(this.#settings.adapters),
            );
        }
        return cache;
    }

    get<TValue>(key: CacheTokenAware<TValue>): Promise<TValue | null> {
        return this.use().get<TValue>(key);
    }

    getOrFail<TValue>(key: CacheTokenAware<TValue>): Promise<TValue> {
        return this.use().getOrFail<TValue>(key);
    }

    getOr<TValue>(
        key: CacheTokenAware<TValue>,
        defaultValue: AsyncLazyable<TValue>,
    ): Promise<TValue> {
        return this.use().getOr(key, defaultValue);
    }

    exists(key: CacheTokenAware): Promise<boolean> {
        return this.use().exists(key);
    }

    missing(key: CacheTokenAware): Promise<boolean> {
        return this.use().missing(key);
    }

    put<TValue>(
        key: CacheTokenAware<TValue>,
        value: TValue,
        ttl?: ITimeSpan | null,
    ): Promise<void> {
        return this.use().put(key, value, ttl);
    }

    getOrPut<TValue>(
        key: CacheTokenAware<TValue>,
        defaultValue: AsyncLazyable<TValue>,
        settings?: GetOrPutSettings,
    ): Promise<TValue> {
        return this.use().getOrPut(key, defaultValue, settings);
    }

    getAndRemove<TValue>(key: CacheTokenAware<TValue>): Promise<TValue | null> {
        return this.use().getAndRemove<TValue>(key);
    }

    removeMany(keys: OneOrMore<CacheTokenAware<string>>): Promise<void> {
        return this.use().removeMany(keys);
    }

    clear(): Promise<void> {
        return this.use().clear();
    }
}
