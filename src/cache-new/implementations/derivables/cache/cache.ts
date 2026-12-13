/**
 * @module Cache
 */

import { KeyNotFoundCacheError } from "@/cache-new/contracts/_module-exports.js";
import { RequiredCacheAdapter } from "@/cache-new/implementations/derivables/cache/required-cache-adapter.js";
import { withCacheSchema } from "@/cache-new/implementations/derivables/cache/with-cache-schema.js";
import { NoOpLockAdapter } from "@/lock/implementations/adapters/no-op-lock-adapter/_module-exports.js";
import { LockFactory } from "@/lock/implementations/derivables/_module-exports.js";
import { withPlugin } from "@/middleware/implementations/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";
import {
    callInvocable,
    isInvocable,
    resolveAsyncLazyable,
    resolveOneOrMore,
} from "@/utilities/_module-exports.js";

import type { StandardSchemaV1 } from "@standard-schema/spec";

import type {
    GetOrPutSettings,
    ICache,
    ICacheAdapter,
} from "@/cache-new/contracts/_module-exports.js";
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
export type CacheSettingsBase<TType = unknown> = {
    /**
     * You can decide the default ttl value. If null is passed then no ttl will be used by default.
     * @default null
     */
    defaultTtl?: ITimeSpan | null;

    /**
     * @default
     * ```ts
     * import { TimeSpan } from "eridu-tech/time-span";
     *
     * TimeSpan.fromSeconds(30);
     * ```
     */
    defaultLockTtl?: ITimeSpan | null;

    /**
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

    /**
     * A standard-schema-compliant schema used to validate cache values.
     * Compatible with libraries such as Zod, ArkType, Valibot, and others
     * that implement the `StandardSchemaV1` specification.
     */
    schema?: StandardSchemaV1<TType>;

    /**
     * Whether to validate values returned by `get` and `getAndRemove`
     * on retrieval, in addition to validating values on write.
     * When `true`, malformed data in the cache is caught at read time
     * rather than silently returned.
     *
     * @default true
     */
    shouldValidateOutput?: boolean;
};

/**
 * Configuration for the `Cache` class.
 * Extends {@link CacheSettingsBase | `CacheSettingsBase`} with a required adapter.
 *
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export type CacheSettings<TType = unknown> = CacheSettingsBase<TType> & {
    /**
     * The underlying cache adapter that handles the actual storage operations.
     */
    adapter: ICacheAdapter<any>;
};

/**
 * IMPORT_PATH: `"eridu-tech/cache"`
 * @group Derivables
 */
export class Cache<TSchema = unknown> implements ICache<TSchema> {
    readonly #adapter: Required<ICacheAdapter<TSchema>>;
    readonly #defaultTtl: TimeSpan | null;
    readonly #defaultLockTtl: TimeSpan | null = null;
    readonly #lockFactory: ILockFactory;

    constructor(settings: CacheSettings<TSchema>) {
        const {
            adapter,
            defaultTtl = null,
            defaultLockTtl = TimeSpan.fromSeconds(30),
            lockFactory = new LockFactory({
                adapter: new NoOpLockAdapter(),
            }),
            schema,
            shouldValidateOutput,
        } = settings;

        this.#lockFactory = lockFactory;
        this.#defaultTtl =
            defaultTtl === null ? null : TimeSpan.fromTimeSpan(defaultTtl);
        this.#defaultLockTtl =
            defaultLockTtl === null
                ? null
                : TimeSpan.fromTimeSpan(defaultLockTtl);
        this.#adapter = new RequiredCacheAdapter(adapter);

        if (schema) {
            this.#adapter = withPlugin(
                new RequiredCacheAdapter(adapter),
                withCacheSchema({
                    schema,
                    shouldValidateOutput,
                }),
            );
        }
    }

    async exists(key: string): Promise<boolean> {
        const value = await this.get(key);
        return value !== null;
    }

    async missing(key: string): Promise<boolean> {
        const hasKey = await this.exists(key);
        return !hasKey;
    }

    async get<TType extends TSchema>(key: string): Promise<TType | null> {
        return (await this.#adapter.get(key)) as TType;
    }

    async getOrFail<TType extends TSchema>(key: string): Promise<TType> {
        const value = await this.get(key);
        if (value === null) {
            throw KeyNotFoundCacheError.create(key);
        }
        return value as TType;
    }

    async getAndRemove<TType extends TSchema>(
        key: string,
    ): Promise<TType | null> {
        return (await this.#adapter.getAndRemove(key)) as TType;
    }

    async getOr<TType extends TSchema>(
        key: string,
        defaultValue: AsyncLazyable<TType>,
    ): Promise<TType> {
        const value = await this.get(key);
        if (value === null) {
            const simplifiedValueToAdd =
                await resolveAsyncLazyable(defaultValue);
            return simplifiedValueToAdd;
        }
        return value as TType;
    }

    async getOrPutLazy<TType extends TSchema>(
        key: string,
        defaultValue: AsyncLazy<TType>,
        settings: Required<GetOrPutSettings>,
    ): Promise<TType> {
        const value = await this.get(key);
        if (value !== null) {
            return value as TType;
        }

        const { ttl, lockTtl } = settings;

        return await this.#lockFactory
            .create(key, {
                ttl: lockTtl,
            })
            .runOrFail(async () => {
                const resolvedValue = await callInvocable(defaultValue);
                await this.put(key, resolvedValue, ttl);
                return resolvedValue;
            });
    }

    async getOrPut<TType extends TSchema>(
        key: string,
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

        return (await this.#adapter.getOrPut(
            key,
            defaultValue,
            ttl === null ? null : TimeSpan.fromTimeSpan(ttl).toEndDate(),
        )) as TType;
    }

    async put<TType extends TSchema>(
        key: string,
        value: TType,
        ttl: ITimeSpan | null = this.#defaultTtl,
    ): Promise<void> {
        await this.#adapter.put(
            key,
            value,
            ttl === null ? null : TimeSpan.fromTimeSpan(ttl).toEndDate(),
        );
    }

    async removeMany(keys: OneOrMore<string>): Promise<void> {
        const keysArr = [...resolveOneOrMore(keys)];
        if (keysArr.length === 0) {
            return;
        }
        await this.#adapter.removeMany(keysArr);
    }

    async clear(): Promise<void> {
        await this.#adapter.removeByPrefix("");
    }
}
