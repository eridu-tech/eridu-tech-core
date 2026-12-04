/**
 * @module TransactionContext
 */

// eslint-disable-next-line @typescript-eslint/no-unused-vars
import type { MandatoryPropagationError } from "@/transaction-context/contracts/transaction.errors.js";
import type { AsyncLazy, OneOrMore } from "@/utilities/_module-exports.js";

/**
 * Exposes the current connection state of a transaction context: the base
 * client and the active transaction, if any.
 *
 * @typeParam TClient - The type of the base (non-transactional) client.
 * @typeParam TTransactionClient - The type of the transaction-scoped client. Defaults to `TClient`.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/contracts"`
 * @group Contracts
 */
export type ITransactionConnection<TClient, TTransactionClient = TClient> = {
    /**
     * The base client that operates outside of any transaction.
     */
    readonly client: TClient;

    /**
     * Whether a transaction is currently active in this context.
     */
    readonly isInTransaction: boolean;

    /**
     * The active transaction-scoped client, or `null` when no transaction is active.
     */
    readonly transaction: TTransactionClient | null;

    /**
     * The client to use for the current scope: the transaction-scoped client
     * when a transaction is active, otherwise the base client.
     */
    readonly current: TClient | TTransactionClient;

    /**
     * Returns the active transaction-scoped client.
     *
     * Calling this method effectively opts the surrounding code into
     * {@link TRANSACTION_PROPAGATION.MANDATORY | `MANDATORY`} transaction propagation: it
     * assumes a transaction is already active and fails fast otherwise.
     *
     * @returns The active transaction-scoped client.
     * @throws {MandatoryPropagationError} When no transaction is currently active.
     */
    getTransactionOrFail(): TTransactionClient;
};

/**
 * Settings for {@link ITransactionHooks.afterCommit | `afterCommit()`}.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/contracts"`
 * @group Contracts
 */
export type TransactionHookSettings = {
    /**
     * Whether to invoke the hook immediately when the context is not in a transaction,
     * instead of discarding it.
     *
     * @default true
     */
    runIfNoTransaction?: boolean;
};

/**
 * A transaction hook with its own settings.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/contracts"`
 * @group Contracts
 */
export type ITransactionHookObject = TransactionHookSettings & {
    /**
     * The hook invocable.
     */
    hook: AsyncLazy<void>;
};

/**
 * A transaction hook: an invocable or an
 * {@link ITransactionHookObject | object} with settings.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/contracts"`
 * @group Contracts
 */
export type TransactionHook = AsyncLazy<void> | ITransactionHookObject;

/**
 * One or more transaction hooks, as accepted by {@link TransactionSettings}.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/contracts"`
 * @group Contracts
 */
export type TransactionHooksInput = OneOrMore<TransactionHook>;

/**
 * Settings shared by transaction-aware operations.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/contracts"`
 * @group Contracts
 */
export type TransactionSettings = {
    /**
     * Runs before the transaction starts.
     */
    beforeStart?: TransactionHooksInput;

    /**
     * Runs after the transaction starts.
     */
    afterStart?: TransactionHooksInput;

    /**
     * Runs before the active transaction commits.
     */
    beforeCommit?: TransactionHooksInput;

    /**
     * Runs after the active transaction commits.
     */
    afterCommit?: TransactionHooksInput;

    /**
     * Runs before the active transaction aborts.
     */
    beforeAbort?: TransactionHooksInput;

    /**
     * Runs after the active transaction aborts.
     */
    afterAbort?: TransactionHooksInput;

    /**
     * How the operation relates to an existing transaction.
     */
    propagation?: TransactionPropagation;
};

/**
 * Settings for {@link ITransactionRunner.run | `run()`}: shared settings plus
 * the invocable to execute within the transaction.
 *
 * @typeParam TValue - The value returned by the invocable.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/contracts"`
 * @group Contracts
 */
export type TransactionRunSettings<TValue = unknown> = TransactionSettings & {
    scope: AsyncLazy<TValue>;
};

/**
 * Settings for {@link ITransactionRunner.runStream | `runStream()`}: an async
 * iterable to wrap with a transaction.
 *
 * @typeParam TValue - The type of the iterable's values.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/contracts"`
 * @group Contracts
 */
export type TransactionStreamSettings<TValue = unknown> =
    TransactionSettings & {
        iterable: AsyncIterable<TValue>;
    };

/**
 * Runs an invocable inside a transaction scope.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/contracts"`
 * @group Contracts
 */
export type ITransactionRunner = {
    /**
     * Runs the invocable with {@link TRANSACTION_PROPAGATION.REQUIRED | `REQUIRED`} propagation:
     * reuses an active transaction, otherwise starts a new one.
     *
     * @returns A promise resolving with the invocable's result.
     */
    run<TValue = void>(
        settings: TransactionRunSettings<TValue>,
    ): Promise<TValue>;

    /**
     * Wraps an async iterable with a transaction using
     * {@link TRANSACTION_PROPAGATION.REQUIRED | `REQUIRED`} propagation: reuses an
     * active transaction, otherwise starts a new one.
     *
     * The transaction starts when the stream is read. A transaction started here is
     * committed when the stream completes and aborted when the stream fails.
     *
     * @param iterable - The async iterable to wrap with the transaction.
     * @returns A readable stream of the wrapped iterable's values.
     */
    runStream<TValue>(
        settings: TransactionStreamSettings<TValue>,
    ): ReadableStream<TValue>;
};

/**
 * Base transaction context contract. Extends {@link ITransactionConnection}
 * with a fail-fast accessor for the active transaction.
 *
 * @typeParam TClient - The type of the base (non-transactional) client.
 * @typeParam TTransactionClient - The type of the transaction-scoped client. Defaults to `TClient`.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/contracts"`
 * @group Contracts
 */
export type ITransactionContextBase<
    TClient = unknown,
    TTransactionClient = TClient,
> = ITransactionConnection<TClient, TTransactionClient> & ITransactionRunner;

/**
 * Lifecycle hooks for reacting to transaction lifecycle events.
 *
 * A hook registers an invocable to run in a transaction phase. Hooks registered for the
 * same phase run in registration order. When no transaction is active,
 * {@link TransactionHookSettings.runIfNoTransaction | `runIfNoTransaction`} decides whether
 * the invocable runs immediately or is discarded.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/contracts"`
 * @group Contracts
 */
export type ITransactionHooks = {
    /**
     * Registers an invocable to run before a transaction starts.
     *
     * When no transaction is active, the invocable runs immediately if
     * {@link TransactionHookSettings.runIfNoTransaction | `runIfNoTransaction`} is `true`;
     * otherwise it is discarded.
     *
     * @param asyncInvocable - The invocable to run before the transaction starts.
     * @param settings - Controls behaviour when no transaction is active.
     * @returns A promise that resolves once the invocable is registered or run.
     */
    beforeStart(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void>;

    /**
     * Registers an invocable to run after a transaction starts.
     *
     * When no transaction is active, the invocable runs immediately if
     * {@link TransactionHookSettings.runIfNoTransaction | `runIfNoTransaction`} is `true`;
     * otherwise it is discarded.
     *
     * @param asyncInvocable - The invocable to run after the transaction starts.
     * @param settings - Controls behaviour when no transaction is active.
     * @returns A promise that resolves once the invocable is registered or run.
     */
    afterStart(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void>;

    /**
     * Registers an invocable to run before the active transaction commits.
     *
     * When no transaction is active, the invocable runs immediately if
     * {@link TransactionHookSettings.runIfNoTransaction | `runIfNoTransaction`} is `true`;
     * otherwise it is discarded.
     *
     * @param asyncInvocable - The invocable to run before the commit.
     * @param settings - Controls behaviour when no transaction is active.
     * @returns A promise that resolves once the invocable is registered or run.
     */
    beforeCommit(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void>;

    /**
     * Registers an invocable to run after the active transaction commits.
     *
     * When no transaction is active, the invocable runs immediately if
     * {@link TransactionHookSettings.runIfNoTransaction | `runIfNoTransaction`} is `true`;
     * otherwise it is discarded.
     *
     * @param asyncInvocable - The invocable to run after the commit.
     * @param settings - Controls behaviour when no transaction is active.
     * @returns A promise that resolves once the invocable is registered or run.
     */
    afterCommit(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void>;

    /**
     * Registers an invocable to run before the active transaction aborts.
     *
     * When no transaction is active, the invocable runs immediately if
     * {@link TransactionHookSettings.runIfNoTransaction | `runIfNoTransaction`} is `true`;
     * otherwise it is discarded.
     *
     * @param asyncInvocable - The invocable to run before the abort.
     * @param settings - Controls behaviour when no transaction is active.
     * @returns A promise that resolves once the invocable is registered or run.
     */
    beforeAbort(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void>;

    /**
     * Registers an invocable to run after the active transaction aborts.
     *
     * When no transaction is active, the invocable runs immediately if
     * {@link TransactionHookSettings.runIfNoTransaction | `runIfNoTransaction`} is `true`;
     * otherwise it is discarded.
     *
     * @param asyncInvocable - The invocable to run after the abort.
     * @param settings - Controls behaviour when no transaction is active.
     * @returns A promise that resolves once the invocable is registered or run.
     */
    afterAbort(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void>;
};

/**
 * Defines how {@link ITransactionContext.run | `run()`} and
 * {@link ITransactionContext.runStream | `runStream()`} should behave in relation to an
 * existing transaction.
 * - `"REQUIRED"`: uses the existing transaction if available, otherwise starts a new one.
 * - `"SUPPORTS"`: uses the existing transaction if available, otherwise executes non-transactionally.
 * - `"MANDATORY"`: requires an existing transaction, throwing an error if none exists.
 * - `"NEVER"`: must execute without a transaction, throwing an error if one exists.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/contracts"`
 * @group Contracts
 */
export const TRANSACTION_PROPAGATION = {
    /**
     * Uses the existing transaction if available, otherwise starts a new one.
     */
    REQUIRED: "REQUIRED",

    /**
     * Uses the existing transaction if available, otherwise executes non-transactionally.
     */
    SUPPORTS: "SUPPORTS",

    /**
     * Requires an existing transaction, throwing an error if none exists.
     */
    MANDATORY: "MANDATORY",

    /**
     * Must execute without a transaction, throwing an error if one exists.
     */
    NEVER: "NEVER",
} as const;

/**
 * A propagation mode from {@link TRANSACTION_PROPAGATION} that controls how
 * {@link ITransactionRunner.run | `run()`} and
 * {@link ITransactionRunner.runStream | `runStream()`} relate to an existing transaction.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/contracts"`
 * @group Contracts
 */
export type TransactionPropagation =
    (typeof TRANSACTION_PROPAGATION)[keyof typeof TRANSACTION_PROPAGATION];

/**
 * A full transaction context. Extends {@link ITransactionContextBase} with the
 * ability to run an invocable inside a transaction scope.
 *
 * @typeParam TClient - The type of the base (non-transactional) client.
 * @typeParam TTransactionClient - The type of the transaction-scoped client. Defaults to `TClient`.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/contracts"`
 * @group Contracts
 */
export type ITransactionContext<
    TClient = unknown,
    TTransactionClient = TClient,
> = ITransactionContextBase<TClient, TTransactionClient> &
    ITransactionRunner &
    ITransactionHooks;

/**
 * A value that is either a plain client or an {@link ITransactionContext}.
 * Used to accept both raw clients and context-aware wrappers interchangeably.
 *
 * @typeParam TClient - The type of the base (non-transactional) client.
 * @typeParam TTransactionClient - The type of the transaction-scoped client. Defaults to `TClient`.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/contracts"`
 * @group Contracts
 */
export type TransactionAware<TClient, TTransactionClient = TClient> =
    TClient | ITransactionContext<TClient, TTransactionClient>;

/**
 * Resolves a registered transaction adapter by name into an {@link ITransactionRunner}.
 *
 * Extends {@link ITransactionHooks}, so an `afterCommit()` hook can be registered directly on
 * the resolver instead of on a resolved runner.
 *
 * @typeParam TAdapters - Union of registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/transaction-context/contracts"`
 * @group Contracts
 */
export type ITransactionContextResolver<TAdapters extends string = string> =
    ITransactionHooks & {
        /**
         * Returns the transaction runner bound to the given adapter, falling back to the default
         * adapter when `adapterName` is omitted.
         *
         * @param adapterName - Name of the adapter to use. Defaults to the configured default adapter.
         * @returns The {@link ITransactionRunner} bound to the resolved adapter.
         * @throws {DefaultAdapterNotDefinedError} When no name is given and no default adapter is configured.
         * @throws {UnregisteredAdapterError} When the given name is not registered.
         */
        use(adapterName?: TAdapters): ITransactionRunner;
    };
