/**
 * @module Cache
 */

import { KeyNotFoundCacheError } from "@/cache/contracts/_module-exports.js";
import { handleUnexpectedCacheAdapterError } from "@/cache/implementations/derivables/cache/handle-unexpected-cache-adapter-error.js";
import { RequiredCacheAdapter } from "@/cache/implementations/derivables/cache/required-cache-adapter.js";
import { NoOpLockAdapter } from "@/lock/implementations/adapters/no-op-lock-adapter/_module-exports.js";
import { LockFactory } from "@/lock/implementations/derivables/_module-exports.js";
import { withPlugin } from "@/middleware/implementations/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";
import {
    callInvocable,
    isInvocable,
    resolveAsyncLazyable,
    resolveOneOrMore,
    validateSync,
} from "@/utilities/_module-exports.js";

import type {
    CacheToken,
    CacheTokenAware,
    GetOrPutSettings,
    ICache,
    ICacheAdapter,
} from "@/cache/contracts/_module-exports.js";
import type { ILockFactory } from "@/lock/contracts/lock-factory.contract.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type {
    AsyncLazy,
    AsyncLazyable,
    OneOrMore,
} from "@/utilities/_module-exports.js";

/**
 * Base configuration shared by all `Cache` variants.
 * Provides optional schema validation for all cached values.
 *
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export type CacheSettingsBase = {
    /**
     * Default TTL for entries written without an explicit TTL.
     * `null` means entries never expire.
     *
     * @default null
     */
    defaultTtl?: ITimeSpan | null;

    /**
     * Default TTL for the lock taken around `getOrPut` misses.
     * `null` means the lock never expires.
     *
     * @default
     * ```ts
     * import { TimeSpan } from "eridu-tech/time-span";
     *
     * TimeSpan.fromSeconds(30);
     * ```
     */
    defaultLockTtl?: ITimeSpan | null;

    /**
     * Creates the locks that serialize `getOrPut` misses.
     * Use a shared adapter, e.g. Redis, to deduplicate work across processes.
     *
     * @default
     * ```ts
     * import { LockFactory } from "eridu-tech/lock";
     * import { NoOpLockAdapter } from "eridu-tech/lock/no-op-lock-adapter";
     *
     * new LockFactory({
     *   adapter: new NoOpLockAdapter(),
     * })
     * ```
     */
    lockFactory?: ILockFactory;
};

/**
 * Configuration for the `Cache` class.
 * Extends {@link CacheSettingsBase | `CacheSettingsBase`} with a required adapter.
 *
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export type CacheSettings = CacheSettingsBase & {
    /**
     * The underlying cache adapter that handles the actual storage operations.
     */
    adapter: ICacheAdapter<any>;
};

/**
 * @internal
 */
function resolveCacheTokenAware<TType>(
    cacheTokenAware: CacheTokenAware<TType>,
): CacheToken<TType> {
    if (typeof cacheTokenAware === "string") {
        return {
            key: cacheTokenAware,
        };
    }
    return cacheTokenAware;
}

/**
 * @internal
 */
function cacheTokenToString<TType>(
    cacheTokenAware: CacheTokenAware<TType>,
): string {
    return resolveCacheTokenAware(cacheTokenAware).key;
}

/**
 * @internal
 */
function validateCacheToken<TType>(
    cacheTokenAware: CacheTokenAware<TType>,
    value: TType,
): TType {
    const { schema } = resolveCacheTokenAware(cacheTokenAware);
    if (schema && value !== null) {
        return validateSync(schema, value);
    }
    return value;
}

/**
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export class Cache<TSchema = unknown> implements ICache<TSchema> {
    readonly #adapter: Required<ICacheAdapter<TSchema>>;
    readonly #defaultTtl: TimeSpan | null;
    readonly #defaultLockTtl: TimeSpan | null = null;
    readonly #lockFactory: ILockFactory;

    constructor(settings: CacheSettings) {
        const {
            adapter,
            defaultTtl = null,
            defaultLockTtl = TimeSpan.fromSeconds(30),
            lockFactory = new LockFactory({
                adapter: new NoOpLockAdapter(),
            }),
        } = settings;

        this.#lockFactory = lockFactory;
        this.#defaultTtl =
            defaultTtl === null ? null : TimeSpan.fromTimeSpan(defaultTtl);
        this.#defaultLockTtl =
            defaultLockTtl === null
                ? null
                : TimeSpan.fromTimeSpan(defaultLockTtl);
        this.#adapter = new RequiredCacheAdapter(
            withPlugin(adapter, handleUnexpectedCacheAdapterError()),
        );
    }

    async exists(key: CacheTokenAware): Promise<boolean> {
        const value = await this.get(cacheTokenToString(key));
        return value !== null;
    }

    async missing(key: CacheTokenAware): Promise<boolean> {
        const hasKey = await this.exists(key);
        return !hasKey;
    }

    async get<TType extends TSchema>(
        key: CacheTokenAware<TType>,
    ): Promise<TType | null> {
        return validateCacheToken(
            key,
            (await this.#adapter.get(cacheTokenToString(key))) as TType | null,
        );
    }

    async getOrFail<TType extends TSchema>(
        key: CacheTokenAware<TType>,
    ): Promise<TType> {
        const value = await this.get(key);
        if (value === null) {
            throw KeyNotFoundCacheError.create(cacheTokenToString(key));
        }
        return value;
    }

    async getAndRemove<TType extends TSchema>(
        key: CacheTokenAware<TType>,
    ): Promise<TType | null> {
        return validateCacheToken(
            key,
            (await this.#adapter.getAndRemove(
                cacheTokenToString(key),
            )) as TType | null,
        );
    }

    async getOr<TType extends TSchema>(
        key: CacheTokenAware<TType>,
        defaultValue: AsyncLazyable<TType>,
    ): Promise<TType> {
        const value = await this.get(key);
        if (value === null) {
            const simplifiedValueToAdd =
                await resolveAsyncLazyable(defaultValue);
            return simplifiedValueToAdd;
        }
        return value;
    }

    async getOrPutLazy<TType extends TSchema>(
        key: CacheTokenAware<TType>,
        defaultValue: AsyncLazy<TType>,
        settings: Required<GetOrPutSettings>,
    ): Promise<TType> {
        const value = await this.get(key);
        if (value !== null) {
            return value;
        }

        const { ttl, lockTtl } = settings;

        return await this.#lockFactory
            .create(cacheTokenToString(key), {
                ttl: lockTtl,
            })
            .runOrFail(async () => {
                const resolvedValue = await callInvocable(defaultValue);
                await this.put(key, resolvedValue, ttl);
                return resolvedValue;
            });
    }

    async getOrPut<TType extends TSchema>(
        key: CacheTokenAware<TType>,
        defaultValue: AsyncLazyable<TType>,
        settings: GetOrPutSettings = {},
    ): Promise<TType> {
        const { ttl = this.#defaultTtl, lockTtl = this.#defaultLockTtl } =
            settings;

        if (isInvocable(defaultValue)) {
            return this.getOrPutLazy(key, defaultValue, {
                ttl,
                lockTtl,
            });
        }

        return validateCacheToken(
            key,
            (await this.#adapter.getOrPut(
                cacheTokenToString(key),
                defaultValue,
                ttl === null ? null : TimeSpan.fromTimeSpan(ttl).toEndDate(),
            )) as TType,
        );
    }

    async put<TType extends TSchema>(
        key: CacheTokenAware<TType>,
        value: TType,
        ttl: ITimeSpan | null = this.#defaultTtl,
    ): Promise<void> {
        await this.#adapter.put(
            cacheTokenToString(key),
            value,
            ttl === null ? null : TimeSpan.fromTimeSpan(ttl).toEndDate(),
        );
    }

    async removeMany(keys: OneOrMore<CacheTokenAware>): Promise<void> {
        const keysArr = [...resolveOneOrMore(keys)].map((key) =>
            cacheTokenToString(key),
        );
        if (keysArr.length === 0) {
            return;
        }
        await this.#adapter.removeMany(keysArr);
    }

    async clear(): Promise<void> {
        await this.#adapter.removeByPrefix("");
    }
}
