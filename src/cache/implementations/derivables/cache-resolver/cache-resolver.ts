/**
 * @module Cache
 */

import { Cache } from "@/cache/implementations/derivables/cache/_module.js";
import {
    DefaultAdapterNotDefinedError,
    UnregisteredAdapterError,
} from "@/utilities/_module-exports.js";

import type { StandardSchemaV1 } from "@standard-schema/spec";

import type {
    CacheSchemaSettings,
    CacheToken,
    GetOrPutSettings,
    ICache,
    ICacheAdapter,
    ICacheBase,
    ICacheResolver,
} from "@/cache/contracts/_module-exports.js";
import type { CacheSettingsBase } from "@/cache/implementations/derivables/cache/_module.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type {
    AsyncLazyable,
    IInitizable,
    OneOrMore,
} from "@/utilities/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export type CacheAdapters<
    TAdapters extends string = string,
    TType = unknown,
> = Partial<Record<TAdapters, ICacheAdapter<TType>>>;

/**
 * Configuration for `CacheResolver`.
 * Registers named cache adapters with optional schema validation and designates a default.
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
     * The alias of the adapter to use when none is explicitly specified. Must be a key in the `adapters` map.
     */
    defaultAdapter?: NoInfer<TAdapters>;
};

/**
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export class CacheResolver<TAdapters extends string = string, TType = unknown>
    implements ICacheResolver<TAdapters, TType>, IInitizable
{
    readonly #settings: CacheResolverSettings<TAdapters, TType>;

    constructor(settings: CacheResolverSettings<TAdapters, TType>) {
        this.#settings = settings;
    }

    readonly #factories = {} as Partial<Record<TAdapters, Cache<TType>>>;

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
            this.#factories[adapterName] = factory as Cache<TType>;
        }
    }

    use(
        adapterName: TAdapters | undefined = this.#settings.defaultAdapter,
    ): ICache<TType> {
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

    get<TValue extends TType>(key: CacheToken<TValue>): Promise<TValue | null> {
        return this.use().get<TValue>(key);
    }

    getOrFail<TValue extends TType>(key: CacheToken<TValue>): Promise<TValue> {
        return this.use().getOrFail<TValue>(key);
    }

    getOr<TValue extends TType>(
        key: CacheToken<TValue>,
        defaultValue: AsyncLazyable<TValue>,
    ): Promise<TValue> {
        return this.use().getOr(key, defaultValue);
    }

    exists(key: string): Promise<boolean> {
        return this.use().exists(key);
    }

    missing(key: string): Promise<boolean> {
        return this.use().missing(key);
    }

    put<TValue extends TType>(
        key: CacheToken<TValue>,
        value: TValue,
        ttl?: ITimeSpan | null,
    ): Promise<void> {
        return this.use().put(key, value, ttl);
    }

    getOrPut<TValue extends TType>(
        key: CacheToken<TValue>,
        defaultValue: AsyncLazyable<TValue>,
        settings?: GetOrPutSettings,
    ): Promise<TValue> {
        return this.use().getOrPut(key, defaultValue, settings);
    }

    getAndRemove<TValue extends TType>(
        key: CacheToken<TValue>,
    ): Promise<TValue | null> {
        return this.use().getAndRemove<TValue>(key);
    }

    removeMany(keys: OneOrMore<string>): Promise<void> {
        return this.use().removeMany(keys);
    }

    clear(): Promise<void> {
        return this.use().clear();
    }

    withSchema<TSchema>(
        schema: StandardSchemaV1<TSchema>,
        settings?: CacheSchemaSettings,
    ): ICacheBase<TSchema> {
        return this.use().withSchema(schema, settings);
    }
}
