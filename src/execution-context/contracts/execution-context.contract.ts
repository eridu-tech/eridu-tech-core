/**
 * @module ExecutionContext
 */

import type { StandardSchemaV1 } from "@standard-schema/spec";

import type {
    Invocable,
    InvocableFn,
    Lazyable,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    ValidationError,
} from "@/utilities/_module-exports.js";

/**
 * A typed key used to store and retrieve a value in an execution context.
 *
 * Tokens are compared by identity, so a token must be created once with
 * {@link contextToken} and reused — two tokens with the same description
 * still address different values.
 *
 * @typeParam TType - The type of the value stored under the token.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/contracts"`
 * @group Contracts
 */
export type ContextToken<TType = unknown> = {
    /**
     * Unique symbol identifying the token.
     */
    readonly contextKey: symbol;

    /**
     * Optional schema that validates the value on read and write.
     */
    readonly schema?: StandardSchemaV1<TType>;

    /**
     * Whether the value stored under this token can be serialized (e.g. safe
     * to persist or transfer across processes).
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
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/contracts"`
 * @group Contracts
 */
export type ContextTokenSettings<TType> = {
    /**
     * Optional schema that validates the value on read and write.
     */
    schema?: StandardSchemaV1<TType>;

    /**
     * Whether the value stored under the token can be serialized (e.g. safe
     * to persist or transfer across processes).
     *
     * @default false
     */
    serializable?: boolean;
};

/**
 * Creates a type-safe context token.
 *
 * @typeParam TType - The type of the value stored under the token.
 * @param id - A human-readable label, used in error messages.
 * @param settings - Optional token settings.
 * @returns A new {@link ContextToken} for `TType`. Each call returns a distinct
 * token, so create it once and export it for reuse.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/contracts"`
 * @group Contracts
 */
export function contextToken<TType>(
    id: string,
    settings: ContextTokenSettings<TType> = {},
): ContextToken<TType> {
    const { schema, serializable = false } = settings;
    return {
        contextKey: Symbol(id),
        serializable,
        schema,
    };
}

/**
 * Configuration for incrementing a numeric context value.
 * Used when updating an existing context value.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/contracts"`
 * @group Contracts
 */
export type IncrementSettings = {
    /**
     * The amount to increment by
     * @default 1
     */
    nbr?: number;

    /**
     * Maximum value cap. If set and the result would exceed this, the value is capped at max.
     * @default null (no maximum)
     */
    max?: number | null;
};

/**
 * Configuration for putting (creating or overwriting) and incrementing a numeric context value.
 * Extends IncrementSettings to allow specifying an initial value if the key doesn't exist.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/contracts"`
 * @group Contracts
 */
export type PutIncrementSettings = IncrementSettings & {
    /**
     * The initial value to use if the key doesn't exist yet, before incrementing.
     * @default 0
     */
    initialValue?: number;
};

/**
 *
 * Configuration for decrementing a numeric context value.
 * Used when updating an existing context value.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/contracts"`
 * @group Contracts
 */
export type DecrementSettings = {
    /**
     * The amount to decrement by
     * @default 1
     */
    nbr?: number;

    /**
     * Minimum value floor. If set and the result would be below this, the value is floored at min.
     * @default null (no minimum)
     */
    min?: number | null;
};

/**
 *
 * Configuration for putting (creating or overwriting) and decrementing a numeric context value.
 * Extends DecrementSettings to allow specifying an initial value if the key doesn't exist.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/contracts"`
 * @group Contracts
 */
export type PutDecrementSettings = DecrementSettings & {
    /**
     * The initial value to use if the key doesn't exist yet, before decrementing.
     * @default 0
     */
    initialValue?: number;
};

/**
 * A token and the value stored under it, as yielded when iterating a context.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/contracts"`
 * @group Contracts
 */
export type ContextEntry = [token: ContextToken, value: unknown];

/**
 * Predicate used by `contains()` to test array items against a condition.
 *
 * @typeParam TValue - The type of the array item.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/contracts"`
 * @group Contracts
 */
export type ContainsPredicate<TValue> = Invocable<
    [value: NoInfer<TValue>],
    boolean
>;

/**
 *
 * Read-only contract for accessing execution context values.
 *
 * This contract provides methods to retrieve values stored in the execution context.
 * It does not allow modifications, making it suitable for passing as a read-only view
 * of the context to functions that should only inspect values, not modify them.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/contracts"`
 * @group Contracts
 */
export type IReadableContext = Iterable<ContextEntry> & {
    /**
     * Checks if an array context value contains a specific item or matches a predicate.
     *
     * @template TValue - The item type in the array
     * @param token - Token representing an array in the context
     * @param matchValue - Either the exact value to find, or a predicate function to test items
     * @returns true if the array contains the value or matches the predicate, false otherwise
     */
    contains<TValue>(
        token: ContextToken<Array<TValue>>,
        matchValue: NoInfer<TValue> | ContainsPredicate<TValue>,
    ): boolean;

    /**
     * Checks if a context value exists (is present in the context).
     *
     * @template TValue - The type of the value
     * @param token - Token representing the value to check
     * @returns true if the value exists, false otherwise
     */
    exists<TValue>(token: ContextToken<TValue>): boolean;

    /**
     * Checks if a context value is missing (not present in the context).
     *
     * @template TValue - The type of the value
     * @param token - Token representing the value to check
     * @returns true if the value is missing, false if it exists
     */
    missing<TValue>(token: ContextToken<TValue>): boolean;

    /**
     * Retrieves a context value, or null if not found.
     *
     * @template TValue - The type of the value
     * @param token - Token representing the value to retrieve
     * @returns The context value, or null if not found
     * @throws {ValidationError} When the schema rejects the value.
     */
    get<TValue>(token: ContextToken<TValue>): TValue | null;

    /**
     * Retrieves a context value with a fallback default value.
     *
     * Returns the stored value if it exists, otherwise returns the provided default.
     * The default value can be a direct value or a lazily-evaluated function.
     *
     * @template TValue - The type of the value
     * @param token - Token representing the value to retrieve
     * @param defaultValue - The default value to return if not found (can be a function)
     * @returns The context value, or the default value if not found
     * @throws {ValidationError} When the schema rejects the value.
     */
    getOr<TValue>(
        token: ContextToken<TValue>,
        defaultValue: Lazyable<TValue>,
    ): TValue;

    /**
     * Retrieves a context value, throwing an error if not found.
     *
     * Use this when you expect the value to be present and want to fail fast
     * if it's missing.
     *
     * @template TValue - The type of the value
     * @param token - Token representing the value to retrieve
     * @returns The context value
     * @throws {NotFoundExecutionContextError} if the value is not found in the context
     * @throws {ValidationError} When the schema rejects the value.
     */
    getOrFail<TValue>(token: ContextToken<TValue>): TValue;

    /**
     * Iterates over the tokens of the stored entries, skipping missing values.
     *
     * @returns An iterable of context tokens
     */
    keys(): Iterable<ContextToken>;

    /**
     * Iterates over the stored values, skipping missing values.
     *
     * @returns An iterable of context values
     */
    values(): Iterable<unknown>;
};

/**
 * IMPORT_PATH: `"eridu-tech/execution-context/contracts"`
 * @group Contracts
 */
export type WhenInvocable = Invocable<[context: IContext], IContext>;

/**
 *
 * Write-only contract for changing execution context values.
 *
 * Holds the mutating operations: `add`, `put`, `update`, and `remove`, plus
 * helpers for numeric increments/decrements, array pushes, and conditional
 * changes via `when()`. It offers no read access — combine it with
 * {@link IReadableContext} through {@link IContext} to read and write.
 *
 * Every method returns {@link IContext}, so calls can be chained.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/contracts"`
 * @group Contracts
 */
export type IWritableContext = {
    /**
     * Adds a value to the context only if it doesn't already exist.
     *
     * If the token already has a value, this operation is a no-op.
     * Useful for initializing context values that should only be set once.
     *
     * @template TValue - The type of the value
     * @param token - Token representing the context key
     * @param value - The value to add
     * @returns This context instance for method chaining
     * @throws {ValidationError} When the schema rejects the value.
     */
    add<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): void;

    /**
     * Puts a value into the context, creating or overwriting any existing value.
     *
     * This is the primary way to set or update a context value.
     * It always succeeds regardless of whether the key existed before.
     *
     * @template TValue - The type of the value
     * @param token - Token representing the context key
     * @param value - The value to store
     * @returns This context instance for method chaining
     * @throws {ValidationError} When the schema rejects the value.
     */
    put<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): void;

    /**
     * Puts a numeric value in the context and increments it.
     *
     * If the key doesn't exist, initializes it with the specified initialValue,
     * then increments it. If it exists, increments the current value.
     * Respects the optional max cap.
     *
     * @param token - Token representing a numeric value in the context
     * @param settings - Configuration for initialization and increment behavior
     * @returns This context instance for method chaining
     * @throws {ValidationError} When the schema rejects the value.
     */
    putIncrement(
        token: ContextToken<number>,
        settings?: PutIncrementSettings,
    ): void;

    /**
     * Puts a numeric value in the context and decrements it.
     *
     * If the key doesn't exist, initializes it with the specified initialValue,
     * then decrements it. If it exists, decrements the current value.
     * Respects the optional min floor.
     *
     * @param token - Token representing a numeric value in the context
     * @param settings - Configuration for initialization and decrement behavior
     * @returns This context instance for method chaining
     * @throws {ValidationError} When the schema rejects the value.
     */
    putDecrement(
        token: ContextToken<number>,
        settings?: PutDecrementSettings,
    ): void;

    /**
     * Puts an array into the context and pushes values to it.
     *
     * If the key doesn't exist, creates a new array with the provided values.
     * If it exists, appends the provided values to the existing array.
     * Enables accumulating arrays in the context.
     *
     * @template TValue - The item type in the array
     * @param token - Token representing an array in the context
     * @param values - The values to push to the array
     * @returns This context instance for method chaining
     * @throws {ValidationError} When the schema rejects the value.
     */
    putPush<TValue>(
        token: ContextToken<Array<TValue>>,
        ...values: NoInfer<Array<TValue>>
    ): void;

    /**
     * Updates an existing context value only if it already exists.
     *
     * If the token doesn't have a value, this operation is a no-op.
     * Useful for safely updating values that should already be present.
     *
     * @template TValue - The type of the value
     * @param token - Token representing the context key
     * @param value - The new value
     * @returns This context instance for method chaining
     * @throws {ValidationError} When the schema rejects the value.
     */
    update<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): void;

    /**
     * Updates an existing numeric value in the context by incrementing it.
     *
     * Only increments if the value already exists.
     * Respects the optional max cap.
     *
     * @param token - Token representing a numeric value in the context
     * @param settings - Configuration for increment behavior
     * @returns This context instance for method chaining
     * @throws {ValidationError} When the schema rejects the value.
     */
    updateIncrement(
        token: ContextToken<number>,
        settings?: IncrementSettings,
    ): void;

    /**
     * Updates an existing numeric value in the context by decrementing it.
     *
     * Only decrements if the value already exists.
     * Respects the optional min floor.
     *
     * @param token - Token representing a numeric value in the context
     * @param settings - Configuration for decrement behavior
     * @returns This context instance for method chaining
     * @throws {ValidationError} When the schema rejects the value.
     */
    updateDecrement(
        token: ContextToken<number>,
        settings?: DecrementSettings,
    ): void;

    /**
     * Updates an existing array in the context by pushing values to it.
     *
     * Only appends to the array if it already exists.
     * If the value doesn't exist, this operation is a no-op.
     *
     * @template TValue - The item type in the array
     * @param token - Token representing an array in the context
     * @param values - The values to push to the array
     * @returns This context instance for method chaining
     * @throws {ValidationError} When the schema rejects the value.
     */
    updatePush<TValue>(
        token: ContextToken<Array<TValue>>,
        ...values: Array<NoInfer<TValue>>
    ): void;

    /**
     * Removes a value from the context.
     *
     * After removal, the token will be missing from the context.
     * Subsequent get() calls will return null.
     *
     * @template TValue - The type of the value
     * @param token - Token representing the context key to remove
     * @returns This context instance for method chaining
     */
    remove<TValue>(token: ContextToken<TValue>): void;

    /**
     * Conditionally applies one or more operations to the context.
     *
     * If the condition evaluates to true, executes all provided invocable functions
     * with this context. The condition can be a direct boolean or a lazy-evaluated function.
     * Useful for conditional context modifications.
     *
     * @param condition - Boolean condition or function that returns a condition
     * @param invocables - Functions to execute if condition is true, each receives this context
     * @returns This context instance for method chaining
     */
    when(
        condition: Lazyable<boolean>,
        ...invocables: Array<WhenInvocable>
    ): void;
};

/**
 *
 * Read-write contract for managing execution context values.
 *
 * This contract extends IReadableContext and adds methods for storing, updating, and removing
 * values from the execution context. All methods return IContext to enable method chaining.
 * It supports various operations: basic put/update/remove, numeric increment/decrement,
 * array push, and conditional operations.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/contracts"`
 * @group Contracts
 */
export type IContext = IReadableContext & IWritableContext;

/**
 *
 * Base contract for execution context operations.
 *
 * Provides methods for executing code within an execution context,
 * ensuring context values are accessible during execution.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/contracts"`
 * @group Contracts
 */
export type IExecutionContextBase = {
    /**
     * Checks whether the execution context is currently active.
     *
     * @returns `true` when inside a scope, otherwise `false`
     */
    isInScope(): boolean;

    /**
     * Executes a function within this execution context.
     *
     * The function runs with this context active, making all stored context values
     * accessible to the function and any functions it calls.
     *
     * @template TValue - The return type of the function
     * @param invocable - The function to execute within this context
     * @returns The return value of the executed function
     */
    run<TValue>(invocable: Invocable<[], TValue>): TValue;

    /**
     * Wraps an async iterable so every iteration runs inside this execution context.
     *
     * Lets the iterable's source read context values while it is being iterated.
     *
     * @template TValue - The item type of the iterable
     * @param iterable - The async iterable to run inside this context
     * @returns An async iterable yielding the same values with the context active
     */
    runStream<TValue>(iterable: AsyncIterable<TValue>): AsyncIterable<TValue>;

    /**
     * Wraps an iterable so every iteration runs inside this execution context.
     *
     * Lets the iterable's source read context values while it is being iterated.
     *
     * @template TValue - The item type of the iterable
     * @param iterable - The iterable to run inside this context
     * @returns An iterable yielding the same values with the context active
     *
     * @experimental
     */
    runStream<TValue>(iterable: Iterable<TValue>): Iterable<TValue>;

    /**
     * Binds a function to this execution context.
     *
     * Returns a new function that, when called, executes the original function
     * within this context. Useful for passing context-bound functions to
     * callbacks, event handlers, or async operations.
     *
     * @template TArgs - The argument types of the function
     * @template TReturn - The return type of the function
     * @param fn - The function to bind to this context
     * @returns A new function that accepts the same arguments and runs within this context
     */
    bind<TArgs extends Array<unknown>, TReturn>(
        fn: Invocable<[...args: TArgs], TReturn>,
    ): InvocableFn<[...args: TArgs], TReturn>;
};

/**
 *
 * Complete execution context contract combining execution capabilities with context management.
 *
 * Combines IExecutionContextBase (for running code with context) and IContext (for reading/writing values).
 * This is the primary contract for working with execution contexts in most scenarios.
 * It allows you to manage context values and execute code within that context.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/contracts"`
 * @group Contracts
 */
export type IExecutionContext = IExecutionContextBase & IContext;
