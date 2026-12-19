/**
 * @module Cache
 */

import type { InferInstance } from "@/utilities/_module-exports.js";

/**
 * The error is thrown when a cache entry with the given key is missing or has
 * expired.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Errors
 */
export class KeyNotFoundCacheError extends Error {
    /**
     * Creates a new `KeyNotFoundCacheError` for the given key.
     *
     * @param key - The missing or expired cache key.
     * @param cause - The underlying error, if any.
     */
    static create(key: string, cause?: unknown): KeyNotFoundCacheError {
        return new KeyNotFoundCacheError(
            key,
            `Key "${key}" is not found`,
            cause,
        );
    }

    /**
     * Note: Do not instantiate `KeyNotFoundCacheError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly key: string,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = KeyNotFoundCacheError.name;
    }
}

/**
 * The error is thrown when the underlying cache adapter fails with an unexpected
 * error while reading an entry. The original adapter error is preserved in the
 * `cause` property.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Errors
 */
export class UnableToGetCacheError extends Error {
    /**
     * Creates a new `UnableToGetCacheError` for the given key.
     *
     * @param key - The cache key that could not be read.
     * @param cause - The underlying adapter error, if any.
     */
    static create(key: string, cause?: unknown): UnableToGetCacheError {
        return new UnableToGetCacheError(
            key,
            `Unable to get cache entry with key "${key}"`,
            cause,
        );
    }

    /**
     * Note: Do not instantiate `UnableToGetCacheError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly key: string,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = UnableToGetCacheError.name;
    }
}

/**
 * The error is thrown when the underlying cache adapter fails with an unexpected
 * error while writing an entry. The original adapter error is preserved in the
 * `cause` property.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Errors
 */
export class UnableToPutCacheError extends Error {
    /**
     * Creates a new `UnableToPutCacheError` for the given key.
     *
     * @param key - The cache key that could not be written.
     * @param cause - The underlying adapter error, if any.
     */
    static create(key: string, cause?: unknown): UnableToPutCacheError {
        return new UnableToPutCacheError(
            key,
            `Unable to put cache entry with key "${key}"`,
            cause,
        );
    }

    /**
     * Note: Do not instantiate `UnableToPutCacheError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly key: string,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = UnableToPutCacheError.name;
    }
}

/**
 * The error is thrown when the underlying cache adapter fails with an unexpected
 * error while removing multiple entries. The original adapter error is preserved
 * in the `cause` property.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Errors
 */
export class UnableToRemoveManyCacheError extends Error {
    /**
     * Creates a new `UnableToRemoveManyCacheError` for the given keys.
     *
     * @param keys - The cache keys that could not be removed.
     * @param cause - The underlying adapter error, if any.
     */
    static create(
        keys: Array<string>,
        cause?: unknown,
    ): UnableToRemoveManyCacheError {
        return new UnableToRemoveManyCacheError(
            keys,
            `Unable to remove cache entries with keys "${keys.join(", ")}"`,
            cause,
        );
    }

    /**
     * Note: Do not instantiate `UnableToRemoveManyCacheError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly keys: Array<string>,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = UnableToRemoveManyCacheError.name;
    }
}

/**
 * The error is thrown when the underlying cache adapter fails with an unexpected
 * error while removing entries by prefix. The original adapter error is preserved
 * in the `cause` property.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Errors
 */
export class UnableToRemoveByPrefixCacheError extends Error {
    /**
     * Creates a new `UnableToRemoveByPrefixCacheError` for the given prefix.
     *
     * @param prefix - The key prefix that could not be removed.
     * @param cause - The underlying adapter error, if any.
     */
    static create(
        prefix: string,
        cause?: unknown,
    ): UnableToRemoveByPrefixCacheError {
        return new UnableToRemoveByPrefixCacheError(
            prefix,
            `Unable to remove cache entries with prefix "${prefix}"`,
            cause,
        );
    }

    /**
     * Note: Do not instantiate `UnableToRemoveByPrefixCacheError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly prefix: string,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = UnableToRemoveByPrefixCacheError.name;
    }
}

/**
 * All cache error classes.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Errors
 */
export const CACHE_ERRORS = {
    KeyNotFound: KeyNotFoundCacheError,
    UnableToGet: UnableToGetCacheError,
    UnableToPut: UnableToPutCacheError,
    UnableToRemoveMany: UnableToRemoveManyCacheError,
    UnableToRemoveByPrefix: UnableToRemoveByPrefixCacheError,
} as const;

/**
 * Union of all cache errors.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Errors
 */
export type AllCacheErrors = InferInstance<
    (typeof CACHE_ERRORS)[keyof typeof CACHE_ERRORS]
>;

/**
 * Returns `true` when `value` is one of the cache errors.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Errors
 */
export function isCacheError(value: unknown): value is AllCacheErrors {
    for (const errorClass of Object.values(CACHE_ERRORS)) {
        if (value instanceof errorClass) {
            return true;
        }
    }
    return false;
}
