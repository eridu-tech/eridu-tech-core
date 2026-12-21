/**
 * @module ExecutionContext
 */

import { AsyncIterableWithContext } from "@/execution-context/implementations/derivables/execution-context/async-iterable-with-context.js";
import { Context } from "@/execution-context/implementations/derivables/execution-context/context.js";
import { IterableWithContext } from "@/execution-context/implementations/derivables/execution-context/iterable-with-context.js";
import { NoOpContext } from "@/execution-context/implementations/derivables/execution-context/no-op-context.js";
import { callInvocable, isAsyncIterable } from "@/utilities/_module-exports.js";

import type {
    ContainsPredicate,
    ContextEntry,
    ContextToken,
    DecrementSettings,
    IContext,
    IExecutionContext,
    IExecutionContextAdapter,
    IncrementSettings,
    PutDecrementSettings,
    PutIncrementSettings,
} from "@/execution-context/contracts/_module-exports.js";
import type {
    Invocable,
    InvocableFn,
    Lazyable,
} from "@/utilities/_module-exports.js";

/**
 * Settings for creating an {@link ExecutionContext}.
 *
 * @group Derivables
 * IMPORT_PATH: `"eridu-tech/execution-context"`
 */
export type ExecutionContextSettings = {
    /**
     * The adapter that stores context values for the current execution scope.
     */
    adapter: IExecutionContextAdapter<IContext>;
};

/**
 * Adapter-backed implementation of {@link IExecutionContext}.
 *
 * Delegates storage and access to the configured
 * {@link IExecutionContextAdapter} (e.g. `AsyncLocalStorage` in Node.js).
 * Outside an active `run()` scope it behaves as an empty context.
 *
 * Provides read/write access to values via {@link ContextToken}s, iteration
 * over entries, and helpers to run or bind functions to the current context.
 *
 * @group Derivables
 * IMPORT_PATH: `"eridu-tech/execution-context"`
 */
export class ExecutionContext implements IExecutionContext {
    readonly #executionContextStorage: IExecutionContextAdapter<IContext>;

    constructor(settings: ExecutionContextSettings) {
        this.#executionContextStorage = settings.adapter;
    }

    *keys(): Iterable<ContextToken> {
        yield* this.#current.keys();
    }

    *values(): Iterable<unknown> {
        yield* this.#current.values();
    }

    *[Symbol.iterator](): Iterator<ContextEntry> {
        yield* this.#current;
    }

    get #current(): IContext {
        const context = this.#executionContextStorage.get();
        if (context === null) {
            return new NoOpContext();
        }
        return context;
    }

    contains<TValue>(
        token: ContextToken<Array<TValue>>,
        matchValue: NoInfer<TValue> | ContainsPredicate<TValue>,
    ): boolean {
        return this.#current.contains(token, matchValue);
    }

    exists<TValue>(token: ContextToken<TValue>): boolean {
        return this.#current.exists(token);
    }

    missing<TValue>(token: ContextToken<TValue>): boolean {
        return this.#current.missing(token);
    }

    get<TValue>(token: ContextToken<TValue>): TValue | null {
        return this.#current.get(token);
    }

    getOr<TValue>(
        token: ContextToken<TValue>,
        defaultValue: Lazyable<TValue>,
    ): TValue {
        return this.#current.getOr(token, defaultValue);
    }

    getOrFail<TValue>(token: ContextToken<TValue>): TValue {
        return this.#current.getOrFail(token);
    }

    add<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): void {
        this.#current.add(token, value);
    }

    put<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): void {
        this.#current.put(token, value);
    }

    putIncrement(
        token: ContextToken<number>,
        settings?: PutIncrementSettings,
    ): void {
        this.#current.putIncrement(token, settings);
    }

    putDecrement(
        token: ContextToken<number>,
        settings?: PutDecrementSettings,
    ): void {
        this.#current.putDecrement(token, settings);
    }

    putPush<TValue>(
        token: ContextToken<Array<TValue>>,
        ...values: Array<NoInfer<TValue>>
    ): void {
        this.#current.putPush(token, ...values);
    }

    update<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): void {
        this.#current.update(token, value);
    }

    updateIncrement(
        token: ContextToken<number>,
        settings?: IncrementSettings,
    ): void {
        this.#current.updateIncrement(token, settings);
    }

    updateDecrement(
        token: ContextToken<number>,
        settings?: DecrementSettings,
    ): void {
        this.#current.updateDecrement(token, settings);
    }

    updatePush<TValue>(
        token: ContextToken<Array<TValue>>,
        ...values: Array<NoInfer<TValue>>
    ): void {
        this.#current.updatePush(token, ...values);
    }

    remove<TValue>(token: ContextToken<TValue>): void {
        this.#current.remove(token);
    }

    clear(): void {
        this.#current.clear();
    }

    when(
        condition: Lazyable<boolean>,
        ...invocables: Array<Invocable<[context: IContext], IContext>>
    ): void {
        this.#current.when(condition, ...invocables);
    }

    isInScope(): boolean {
        return this.#executionContextStorage.get() !== null;
    }

    #snapshot(): IContext {
        const currentContext = this.#executionContextStorage.get();
        if (currentContext === null) {
            return new Context();
        }
        return Context.copy(currentContext);
    }

    run<TValue>(invocable: Invocable<[], TValue>): TValue {
        return this.#executionContextStorage.run(this.#snapshot(), () => {
            return callInvocable(invocable);
        });
    }

    runStream<TValue>(iterable: AsyncIterable<TValue>): AsyncIterable<TValue>;
    runStream<TValue>(iterable: Iterable<TValue>): Iterable<TValue>;
    runStream<TValue>(
        iterable: Iterable<TValue> | AsyncIterable<TValue>,
    ): Iterable<TValue> | AsyncIterable<TValue> {
        if (isAsyncIterable(iterable)) {
            return new AsyncIterableWithContext(
                iterable,
                this.#snapshot(),
                this.#executionContextStorage,
            );
        }
        return new IterableWithContext(
            iterable,
            this.#snapshot(),
            this.#executionContextStorage,
        );
    }

    bind<TArgs extends Array<unknown>, TReturn>(
        fn: Invocable<[...args: TArgs], TReturn>,
    ): InvocableFn<[...args: TArgs], TReturn> {
        const context = this.#snapshot();
        return (...args: TArgs): TReturn => {
            return this.#executionContextStorage.run(context, () => {
                return callInvocable(fn, ...args);
            });
        };
    }
}

/**
 * @internal
 */
export function serializeContext(context: IContext): Array<ContextEntry> {
    return [...context].filter(([contextToken]) => {
        return contextToken.serializable;
    });
}

/**
 * @internal
 */
export function restoreContext<TValue>(
    serializedContext: Array<ContextEntry>,
    executionContext: IExecutionContext,
    scope: InvocableFn<[], TValue>,
): TValue {
    return executionContext.run(() => {
        for (const [contextToken, value] of serializedContext) {
            executionContext.put(contextToken, value);
        }
        return scope();
    });
}
