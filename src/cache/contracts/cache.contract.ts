/**
 * @module Cache
 */

import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { AsyncLazyable, OneOrMore } from "@/utilities/_module-exports.js";

/**
 * Read-only cache contract.
 *
 * @typeParam TSchema - Union of all value types the cache can hold.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type IReadableCache<TSchema = unknown> = {
    /**
     * Returns the value for `key`, or `null` when missing or expired.
     *
     * @throws {UnableToGetCacheError} When the adapter fails.
     * @throws {ValidationError} When the schema rejects the value.
     */
    get<TType extends TSchema>(key: string): Promise<TType | null>;

    /**
     * Returns the value for `key`.
     *
     * @throws {KeyNotFoundCacheError} When the key is missing or expired.
     * @throws {UnableToGetCacheError} When the adapter fails.
     * @throws {ValidationError} When the schema rejects the value.
     */
    getOrFail<TType extends TSchema>(key: string): Promise<TType>;

    /**
     * Returns the value for `key`, or `defaultValue` on a miss.
     *
     * @throws {UnableToGetCacheError} When the adapter fails.
     * @throws {ValidationError} When the schema rejects the value.
     */
    getOr<TType extends TSchema>(
        key: string,
        defaultValue: AsyncLazyable<TType>,
    ): Promise<TType>;

    /**
     * Returns `true` when `key` exists and has not expired.
     *
     * @throws {UnableToGetCacheError} When the adapter fails.
     * @throws {ValidationError} When the schema rejects the value.
     */
    exists(key: string): Promise<boolean>;

    /**
     * Returns `true` when `key` is missing or expired.
     *
     * @throws {UnableToGetCacheError} When the adapter fails.
     * @throws {ValidationError} When the schema rejects the value.
     */
    missing(key: string): Promise<boolean>;
};

/**
 * Settings for overriding how {@link IWritableCache.getOrPut} stores the entry
 * it writes.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type GetOrPutSettings = {
    /**
     * Time-to-live for the stored entry.
     * `null` means the entry never expires; when omitted the cache default is used.
     */
    ttl?: ITimeSpan | null;

    /**
     * Time-to-live for the lock that serializes concurrent `getOrPut` calls for
     * the same key. `null` means the lock never expires.
     *
     * Only used when a function is passed as `defaultValue`.
     */
    lockTtl?: ITimeSpan | null;
};

/**
 * Writable cache contract.
 *
 * @typeParam TSchema - Union of all value types the cache can hold.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type IWritableCache<TSchema = unknown> = {
    /**
     * Stores `value` under `key`, replacing any existing entry.
     *
     * @param ttl - `null` means the entry never expires.
     *
     * @throws {UnableToPutCacheError} When the adapter fails.
     * @throws {ValidationError} When the schema rejects the value.
     */
    put<TType extends TSchema>(
        key: string,
        value: TType,
        ttl?: ITimeSpan | null,
    ): Promise<void>;

    /**
     * Returns the value for `key`, or stores and returns `defaultValue` on a miss.
     *
     * Function defaults acquire a lock around the miss, so they can also throw
     * the lock errors below.
     *
     * @param settings - TTL and locking behavior for the write.
     *
     * @throws {UnableToGetCacheError} When the adapter fails to read.
     * @throws {UnableToPutCacheError} When the adapter fails to write.
     * @throws {ValidationError} When the schema rejects the value.
     * @throws {FailedAcquireLockError} When the lock is already held.
     * @throws {UnableToAcquireLockError} When the lock adapter fails to acquire.
     */
    getOrPut<TType extends TSchema>(
        key: string,
        defaultValue: AsyncLazyable<TType>,
        settings?: GetOrPutSettings,
    ): Promise<TType>;

    /**
     * Removes `key` and returns its value, or `null` when missing.
     *
     * @throws {UnableToGetCacheError} When the adapter fails to read.
     * @throws {UnableToRemoveManyCacheError} When the adapter fails to remove.
     * @throws {ValidationError} When the schema rejects the value.
     */
    getAndRemove<TType extends TSchema>(key: string): Promise<TType | null>;

    /**
     * Removes one or more keys. Missing keys are ignored.
     *
     * @throws {UnableToRemoveManyCacheError} When the adapter fails.
     */
    removeMany(keys: OneOrMore<string>): Promise<void>;

    /**
     * Removes every entry.
     *
     * @throws {UnableToRemoveByPrefixCacheError} When the adapter fails.
     */
    clear(): Promise<void>;
};

/**
 * Cache contract with both read and write access.
 *
 * @typeParam TSchema - Union of all value types the cache can hold.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type ICacheBase<TSchema = unknown> = IReadableCache<TSchema> &
    IWritableCache<TSchema>;

/**
 * Settings for {@link ICacheSchema.withSchema}.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type CacheSchemaSettings = {
    /**
     * Also validate values read from the adapter, not just values on write.
     *
     * @default true
     */
    shouldValidateOutput?: boolean;
};

/**
 * Adds schema validation support to a cache.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type ICacheSchema = {
    /**
     * Returns a typed cache view that validates values with a
     * Standard Schema validator.
     *
     * Writes are always validated; reads are validated when
     * {@link CacheSchemaSettings.shouldValidateOutput} is `true`.
     *
     * @typeParam TSchema - The validated value type.
     * @param schema - A Standard Schema validator, such as Zod or Valibot.
     * @param settings - Controls output validation.
     * @returns A cache whose values are validated as `TSchema`.
     */
    withSchema<TSchema>(
        schema: StandardSchemaV1<TSchema>,
        settings?: CacheSchemaSettings,
    ): ICacheBase<TSchema>;
};

/**
 * Full cache contract combining read/write access with schema validation.
 *
 * @typeParam TSchema - Union of all value types the cache can hold.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type ICache<TType = unknown> = ICacheBase<TType> & ICacheSchema;
