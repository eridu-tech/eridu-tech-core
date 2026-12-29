// oxlint-disable-next-line no-unused-vars
import { KeyNotFoundSessionError } from "@/session/contracts/session.errors.js";

import type {
    Invocable,
    Lazyable,
    // oxlint-disable-next-line @typescript-eslint/no-unused-vars
    ValidationError,
} from "@/utilities/impl/core/_module-exports.js";
import type { StandardSchemaV1 } from "@standard-schema/spec";

/**
 * A session token that carries a session key, an optional schema, an
 * encryption flag, and the type of the value stored under it.
 *
 * The `sessionKey` property holds the runtime key. The phantom `_type`
 * property lets TypeScript infer the stored value type from the token.
 *
 * @typeParam TType - The type of the value stored under the token.
 */
export type SessionToken<TType = unknown> = {
    /**
     * The session key string.
     */
    readonly sessionKey: string;

    /**
     * Optional schema used to validate values read from or written to the key.
     */
    readonly schema?: StandardSchemaV1<TType>;

    /**
     * Whether values stored under `sessionKey` are encrypted in the session
     * store.
     *
     * @default false
     */
    readonly encrypted: boolean;

    /**
     * Phantom type used only for inference. Never set at runtime.
     */
    readonly _type?: TType;
};

/**
 * Options for creating a {@link SessionToken}.
 *
 * @typeParam TType - The type of the value stored under the key.
 */
export type SessionTokenSettings<TType> = {
    /**
     * Optional schema used to validate values read from or written to the key.
     */
    schema?: StandardSchemaV1<TType>;

    /**
     * Whether values stored under the key are encrypted in the session store.
     *
     * @default false
     */
    encrypted?: boolean;
};

/**
 * Creates a typed session token for values of type `TType`.
 *
 * @typeParam TType - The type of the value stored under the key.
 * @param key - The session key string.
 * @param settings - Optional token settings.
 * @returns A new {@link SessionToken} for `key`.
 */
export function sessionToken<TType>(
    key: string,
    settings: SessionTokenSettings<TType> = {},
): SessionToken<TType> {
    const { schema, encrypted = false } = settings;
    return {
        sessionKey: key,
        schema,
        encrypted,
    };
}

/**
 * Settings for incrementing a numeric session value.
 */
export type IncrementSettings = {
    /**
     * Amount to add.
     * @default 1
     */
    nbr?: number;

    /**
     * Maximum value cap. `null` means no maximum.
     * @default null
     */
    max?: number | null;
};

/**
 * Settings for putting and incrementing a numeric session value.
 */
export type PutIncrementSettings = IncrementSettings & {
    /**
     * Value used when the key is missing, before incrementing.
     * @default 0
     */
    initialValue?: number;
};

/**
 * Settings for decrementing a numeric session value.
 */
export type DecrementSettings = {
    /**
     * Amount to subtract.
     * @default 1
     */
    nbr?: number;

    /**
     * Minimum value floor. `null` means no minimum.
     * @default null
     */
    min?: number | null;
};

/**
 * Settings for putting and decrementing a numeric session value.
 */
export type PutDecrementSettings = DecrementSettings & {
    /**
     * Value used when the key is missing, before decrementing.
     * @default 0
     */
    initialValue?: number;
};

/**
 * A `[token, value]` pair yielded when iterating the current session.
 */
export type SessionEntry = [token: SessionToken, value: unknown];

/**
 * Predicate used by `contains()` to test an array item.
 *
 * @typeParam TValue - The array item type.
 */
export type ContainsPredicate<TValue> = Invocable<[value: NoInfer<TValue>], boolean>;

/**
 * Read only view of the current session values.
 *
 * Iterable over stored `[token, value]` entries.
 */
export type IReadableCurrentSession = Iterable<SessionEntry> & {
    readonly id: string;

    /**
     * Checks whether the array stored under `token` contains `matchValue`
     * or matches the predicate.
     *
     * @param token - Token for the array value.
     * @param matchValue - Value to find or predicate to match.
     * @throws {ValidationError} When the schema rejects the value.
     */
    contains<TValue>(
        token: SessionToken<Array<TValue>>,
        matchValue: NoInfer<TValue> | ContainsPredicate<TValue>,
    ): boolean;

    /**
     * Returns `true` when `token` has a value.
     */
    exists<TValue>(token: SessionToken<TValue>): boolean;

    /**
     * Returns `true` when `token` has no value.
     */
    missing<TValue>(token: SessionToken<TValue>): boolean;

    /**
     * Gets the value for `token`, or `null` when missing.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    get<TValue>(token: SessionToken<TValue>): TValue | null;

    /**
     * Gets the value for `token`, or resolves `defaultValue` when missing.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    getOr<TValue>(token: SessionToken<TValue>, defaultValue: Lazyable<TValue>): TValue;

    /**
     * Gets the value for `token`, throwing when missing.
     *
     * @throws {KeyNotFoundSessionError} When the value is missing.
     * @throws {ValidationError} When the schema rejects the value.
     */
    getOrFail<TValue>(token: SessionToken<TValue>): TValue;

    /**
     * Iterates over stored session tokens.
     */
    keys(): Iterable<SessionToken>;

    /**
     * Iterates over stored session values.
     */
    values(): Iterable<unknown>;
};

/**
 * Callback invoked by `when()` with the current session.
 */
export type WhenInvocable = Invocable<[context: ICurrentSession], ICurrentSession>;

/**
 * Write only contract for mutating current session values.
 *
 * Methods mutate the current session in place and return `void`.
 */
export type IWritableCurrentSession = {
    /**
     * Sets `value` only if `token` is not already set.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    add<TValue>(token: SessionToken<TValue>, value: NoInfer<TValue>): void;

    /**
     * Sets `value`, overwriting any existing value.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    put<TValue>(token: SessionToken<TValue>, value: NoInfer<TValue>): void;

    /**
     * Increments a numeric value, initializing it with `initialValue` (default `0`)
     * when missing. Respects `max`.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    putIncrement(token: SessionToken<number>, settings?: PutIncrementSettings): void;

    /**
     * Decrements a numeric value, initializing it with `initialValue` (default `0`)
     * when missing. Respects `min`.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    putDecrement(token: SessionToken<number>, settings?: PutDecrementSettings): void;

    /**
     * Pushes values onto an array value, creating it when missing.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    putPush<TValue>(token: SessionToken<Array<TValue>>, ...values: Array<NoInfer<TValue>>): void;

    /**
     * Sets `value` only if `token` already exists.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    update<TValue>(token: SessionToken<TValue>, value: NoInfer<TValue>): void;

    /**
     * Increments a numeric value if it exists. Respects `max`.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    updateIncrement(token: SessionToken<number>, settings?: IncrementSettings): void;

    /**
     * Decrements a numeric value if it exists. Respects `min`.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    updateDecrement(token: SessionToken<number>, settings?: DecrementSettings): void;

    /**
     * Pushes values onto an existing array value.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    updatePush<TValue>(token: SessionToken<Array<TValue>>, ...values: Array<NoInfer<TValue>>): void;

    /**
     * Removes the value for `token`.
     */
    remove<TValue>(token: SessionToken<TValue>): void;

    /**
     * Removes all values from the current session.
     */
    clear(): void;

    /**
     * Rotates the session id while preserving its data.
     *
     * Removes the previous stored session immediately and assigns a new id.
     * The new session receives a fresh TTL. Removal is not rolled back if the
     * surrounding request fails, and the new session is persisted only after
     * the request succeeds.
     *
     * Call this after authentication to prevent session fixation.
     * Rejects when the session store cannot be updated.
     */
    regenerate(): Promise<void>;

    /**
     * Destroys the current session data and replaces the session id.
     *
     * Removes the stored session immediately and clears all values. The new
     * session receives a fresh TTL. Removal is not rolled back if the
     * surrounding request fails, and the new session is persisted only after
     * the request succeeds.
     *
     * Rejects when the session store cannot be updated.
     */
    invalidate(): Promise<void>;

    /**
     * Runs `invocables` with the current session when `condition` is true.
     */
    when(condition: Lazyable<boolean>, ...invocables: Array<WhenInvocable>): void;
};

/**
 * Read and write current session contract: {@link IReadableCurrentSession} plus
 * {@link IWritableCurrentSession}.
 */
export type ICurrentSession = IReadableCurrentSession & IWritableCurrentSession;
