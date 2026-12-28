// oxlint-disable-next-line no-unused-vars
import { NotFoundExecutionContextError } from "@/execution-context/contracts/execution-context.errors.js";

import type {
    Invocable,
    InvocableFn,
    Lazyable,
    // oxlint-disable-next-line @typescript-eslint/no-unused-vars
    ValidationError,
} from "@/utilities/impl/core/_module-exports.js";
import type { StandardSchemaV1 } from "@standard-schema/spec";

/**
 * A typed key for storing and retrieving a value in an execution context.
 *
 * Tokens are compared by symbol identity. Create each token once with
 * {@link contextToken} and reuse it. Use `makeSerializableFactory` to mark
 * a token as serializable.
 *
 * @typeParam TType - The type of the value stored under the token.
 */
export type ContextToken<TType = unknown> = {
    /**
     * Unique symbol identifying the token.
     */
    readonly contextKey: symbol;

    /**
     * Optional schema that validates values on read and write.
     */
    readonly schema?: StandardSchemaV1<TType>;

    /**
     * Whether this token and its value can be serialized.
     *
     * @default false
     */
    readonly serializable: boolean;

    /**
     * Phantom type used only for inference; never set at runtime.
     */
    readonly _type?: TType;
};

/**
 * Options for creating a {@link ContextToken}.
 *
 * @typeParam TType - The type of the value stored under the token.
 */
export type ContextTokenSettings<TType> = {
    /**
     * Optional schema that validates values on read and write.
     */
    schema?: StandardSchemaV1<TType>;
};

/**
 * Creates a type-safe, non-serializable context token.
 *
 * @typeParam TType - The type of the value stored under the token.
 * @param id - A human-readable label used in error messages.
 * @param settings - Optional token settings.
 * @returns A new {@link ContextToken} for `TType`. Each call creates a distinct
 * token, so create it once and reuse it.
 */
export function contextToken<TType>(
    id: string,
    settings: ContextTokenSettings<TType> = {},
): ContextToken<TType> {
    const { schema } = settings;
    return {
        contextKey: Symbol(id),
        serializable: false,
        schema,
    };
}

/**
 * Settings for incrementing a numeric context value.
 */
export type IncrementSettings = {
    /**
     * Amount to add.
     * @default 1
     */
    nbr?: number;

    /**
     * Maximum value cap; null means no maximum.
     * @default null
     */
    max?: number | null;
};

/**
 * Settings for putting and incrementing a numeric context value.
 */
export type PutIncrementSettings = IncrementSettings & {
    /**
     * Value used when the token is missing, before incrementing.
     * @default 0
     */
    initialValue?: number;
};

/**
 * Settings for decrementing a numeric context value.
 */
export type DecrementSettings = {
    /**
     * Amount to subtract.
     * @default 1
     */
    nbr?: number;

    /**
     * Minimum value floor; null means no minimum.
     * @default null
     */
    min?: number | null;
};

/**
 * Settings for putting and decrementing a numeric context value.
 */
export type PutDecrementSettings = DecrementSettings & {
    /**
     * Value used when the token is missing, before decrementing.
     * @default 0
     */
    initialValue?: number;
};

/**
 * A `[token, value]` pair yielded when iterating a context.
 */
export type ContextEntry = [token: ContextToken, value: unknown];

/**
 * Predicate used by `contains()` to test an array item.
 *
 * @typeParam TValue - The array item type.
 */
export type ContainsPredicate<TValue> = Invocable<[value: NoInfer<TValue>], boolean>;

/**
 * Read-only view of execution context values.
 *
 * Iterable over stored `[token, value]` entries.
 */
export type IReadableContext = Iterable<ContextEntry> & {
    /**
     * Checks whether the array stored under `token` contains `matchValue`
     * or matches the predicate.
     *
     * @param token - Token for the array value.
     * @param matchValue - Value to find or predicate to match.
     * @throws {ValidationError} When the schema rejects the value.
     */
    contains<TValue>(
        token: ContextToken<Array<TValue>>,
        matchValue: NoInfer<TValue> | ContainsPredicate<TValue>,
    ): boolean;

    /**
     * Returns `true` when `token` has a value.
     */
    exists<TValue>(token: ContextToken<TValue>): boolean;

    /**
     * Returns `true` when `token` has no value.
     */
    missing<TValue>(token: ContextToken<TValue>): boolean;

    /**
     * Gets the value for `token`, or `null` when missing.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    get<TValue>(token: ContextToken<TValue>): TValue | null;

    /**
     * Gets the value for `token`, or resolves `defaultValue` when missing.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    getOr<TValue>(token: ContextToken<TValue>, defaultValue: Lazyable<TValue>): TValue;

    /**
     * Gets the value for `token`, throwing when missing.
     *
     * @throws {NotFoundExecutionContextError} When the value is missing.
     * @throws {ValidationError} When the schema rejects the value.
     */
    getOrFail<TValue>(token: ContextToken<TValue>): TValue;

    /**
     * Iterates over stored tokens.
     */
    keys(): Iterable<ContextToken>;

    /**
     * Iterates over stored values.
     */
    values(): Iterable<unknown>;
};

/**
 * Callback invoked by `when()` with the current context.
 */
export type WhenInvocable = Invocable<[context: IContext], IContext>;

/**
 * Write-only contract for mutating execution context values.
 *
 * Methods mutate the active context in place and return `void`.
 */
export type IWritableContext = {
    /**
     * Sets `value` only if `token` is not already set.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    add<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): void;

    /**
     * Sets `value`, overwriting any existing value.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    put<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): void;

    /**
     * Increments a numeric value, initializing it with `initialValue` (default `0`)
     * when missing. Respects `max`.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    putIncrement(token: ContextToken<number>, settings?: PutIncrementSettings): void;

    /**
     * Decrements a numeric value, initializing it with `initialValue` (default `0`)
     * when missing. Respects `min`.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    putDecrement(token: ContextToken<number>, settings?: PutDecrementSettings): void;

    /**
     * Pushes values onto an array value, creating it when missing.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    putPush<TValue>(token: ContextToken<Array<TValue>>, ...values: Array<NoInfer<TValue>>): void;

    /**
     * Sets `value` only if `token` already exists.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    update<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): void;

    /**
     * Increments a numeric value if it exists. Respects `max`.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    updateIncrement(token: ContextToken<number>, settings?: IncrementSettings): void;

    /**
     * Decrements a numeric value if it exists. Respects `min`.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    updateDecrement(token: ContextToken<number>, settings?: DecrementSettings): void;

    /**
     * Pushes values onto an existing array value.
     *
     * @throws {ValidationError} When the schema rejects the value.
     */
    updatePush<TValue>(token: ContextToken<Array<TValue>>, ...values: Array<NoInfer<TValue>>): void;

    /**
     * Removes the value for `token`.
     */
    remove<TValue>(token: ContextToken<TValue>): void;

    /**
     * Removes all values from the current context scope.
     */
    clear(): void;

    /**
     * Runs `invocables` with the current context when `condition` is true.
     */
    when(condition: Lazyable<boolean>, ...invocables: Array<WhenInvocable>): void;
};

/**
 * Read/write execution context contract: {@link IReadableContext} plus
 * {@link IWritableContext}.
 */
export type IContext = IReadableContext & IWritableContext;

/**
 * Contract for running code within an execution context.
 */
export type IExecutionContextBase = {
    /**
     * Returns `true` when a context is active in the current scope.
     */
    isInScope(): boolean;

    /**
     * Runs `invocable` with the current context active and returns its result.
     */
    run<TValue>(invocable: Invocable<[], TValue>): TValue;

    /**
     * Wraps an async iterable so each iteration step runs with the current context.
     */
    runStream<TValue>(iterable: AsyncIterable<TValue>): AsyncIterable<TValue>;

    /**
     * Wraps an iterable so each iteration step runs with the current context.
     *
     * @experimental
     */
    runStream<TValue>(iterable: Iterable<TValue>): Iterable<TValue>;

    /**
     * Returns a function bound to the current context snapshot.
     */
    bind<TArgs extends Array<unknown>, TReturn>(
        fn: Invocable<[...args: TArgs], TReturn>,
    ): InvocableFn<[...args: TArgs], TReturn>;
};

/**
 * Full execution context contract combining {@link IExecutionContextBase} and
 * {@link IContext}.
 */
export type IExecutionContext = IExecutionContextBase & IContext;
