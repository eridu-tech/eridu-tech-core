/**
 * @module ExecutionContext
 */

import { Context } from "@/execution-context/implementations/derivables/execution-context/context.js";
import { NoOpContext } from "@/execution-context/implementations/derivables/execution-context/no-op-context.js";
import { callInvocable, isAsyncIterable } from "@/utilities/_module-exports.js";

import type {
    ContextToken,
    DecrementSettings,
    IContext,
    ICopyableContext,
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
 * @internal
 */
function asyncIteratorWithContext<TValue>(
    iterator: AsyncIterator<TValue>,
    context: ICopyableContext,
    executionContextStorage: IExecutionContextAdapter<ICopyableContext>,
): AsyncIterator<TValue> {
    const iteratorNext = iterator.next.bind(iterator);
    const iteratorReturn = iterator.return?.bind(iterator);
    const iteratorThrow = iterator.throw?.bind(iterator);
    return {
        next(
            ...[value]: [] | [unknown]
        ): Promise<IteratorResult<TValue, unknown>> {
            return executionContextStorage.run(context, () => {
                return iteratorNext(value);
            });
        },
        ...(iteratorReturn !== undefined && {
            return(value?: unknown): Promise<IteratorResult<TValue, unknown>> {
                return executionContextStorage.run(context, () => {
                    return iteratorReturn(value);
                });
            },
        }),
        ...(iteratorThrow !== undefined && {
            throw(e?: unknown): Promise<IteratorResult<TValue>> {
                return executionContextStorage.run(context, () => {
                    return iteratorThrow(e);
                });
            },
        }),
    };
}

/**
 * @internal
 */
class AsyncIterableWithContext<TValue> implements AsyncIterable<TValue> {
    constructor(
        private readonly iterable: AsyncIterable<TValue>,
        private readonly context: ICopyableContext,
        private readonly executionContextStorage: IExecutionContextAdapter<ICopyableContext>,
    ) {}

    [Symbol.asyncIterator](): AsyncIterator<TValue> {
        return asyncIteratorWithContext(
            this.iterable[Symbol.asyncIterator](),
            this.context,
            this.executionContextStorage,
        );
    }
}

/**
 * @internal
 */
function iteratorWithContext<TValue>(
    iterator: Iterator<TValue>,
    context: ICopyableContext,
    executionContextStorage: IExecutionContextAdapter<ICopyableContext>,
): Iterator<TValue> {
    const iteratorNext = iterator.next.bind(iterator);
    const iteratorReturn = iterator.return?.bind(iterator);
    const iteratorThrow = iterator.throw?.bind(iterator);
    return {
        next(...[value]: [] | [unknown]): IteratorResult<TValue, unknown> {
            return executionContextStorage.run(context, () => {
                return iteratorNext(value);
            });
        },
        ...(iteratorReturn !== undefined && {
            return(value?: unknown): IteratorResult<TValue, unknown> {
                return executionContextStorage.run(context, () => {
                    return iteratorReturn(value);
                });
            },
        }),
        ...(iteratorThrow !== undefined && {
            throw(e?: unknown): IteratorResult<TValue> {
                return executionContextStorage.run(context, () => {
                    return iteratorThrow(e);
                });
            },
        }),
    };
}

/**
 * @internal
 */
class IterableWithContext<TValue> implements Iterable<TValue> {
    constructor(
        private readonly iterable: Iterable<TValue>,
        private readonly context: ICopyableContext,
        private readonly executionContextStorage: IExecutionContextAdapter<ICopyableContext>,
    ) {}

    [Symbol.iterator](): Iterator<TValue> {
        return iteratorWithContext(
            this.iterable[Symbol.iterator](),
            this.context,
            this.executionContextStorage,
        );
    }
}

/**
 * IMPORT_PATH: `"eridu-tech/execution-context"`
 *
 * Manages execution context values and provides a way to execute functions within a context.
 *
 * The ExecutionContext class serves as the main entry point for context management.
 * It delegates all operations to an underlying context adapter that handles the actual
 * storage and lifecycle of context values. This allows different adapter implementations
 * (e.g., AsyncLocalStorage for Node.js) to manage context differently.
 *
 * Provides methods to:
 * - Get, set, update, and remove context values using context tokens
 * - Execute functions within a specific context
 * - Bind functions to capture and preserve context across async boundaries
 *
 * @group Derivables
 */
export class ExecutionContext implements IExecutionContext {
    /**
     * Creates a new ExecutionContext instance.
     *
     * @param executionContextStorage - The adapter responsible for storing and managing context values
     */
    constructor(
        private readonly executionContextStorage: IExecutionContextAdapter<ICopyableContext>,
    ) {}

    private get current(): ICopyableContext {
        const context = this.executionContextStorage.get();
        if (context === null) {
            return new NoOpContext();
        }
        return context;
    }

    contains<TValue>(
        token: ContextToken<Array<TValue>>,
        matchValue:
            NoInfer<TValue> | Invocable<[value: NoInfer<TValue>], boolean>,
    ): boolean {
        return this.current.contains(token, matchValue);
    }

    exists<TValue>(token: ContextToken<TValue>): boolean {
        return this.current.exists(token);
    }

    missing<TValue>(token: ContextToken<TValue>): boolean {
        return this.current.missing(token);
    }

    get<TValue>(token: ContextToken<TValue>): TValue | null {
        return this.current.get(token);
    }

    getOr<TValue>(
        token: ContextToken<TValue>,
        defaultValue: Lazyable<TValue>,
    ): TValue {
        return this.current.getOr(token, defaultValue);
    }

    getOrFail<TValue>(token: ContextToken<TValue>): TValue {
        return this.current.getOrFail(token);
    }

    add<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): IContext {
        return this.current.add(token, value);
    }

    put<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): IContext {
        return this.current.put(token, value);
    }

    putIncrement(
        token: ContextToken<number>,
        settings?: PutIncrementSettings,
    ): IContext {
        return this.current.putIncrement(token, settings);
    }

    putDecrement(
        token: ContextToken<number>,
        settings?: PutDecrementSettings,
    ): IContext {
        return this.current.putDecrement(token, settings);
    }

    putPush<TValue>(
        token: ContextToken<Array<TValue>>,
        ...values: Array<NoInfer<TValue>>
    ): IContext {
        return this.current.putPush(token, ...values);
    }

    update<TValue>(
        token: ContextToken<TValue>,
        value: NoInfer<TValue>,
    ): IContext {
        return this.current.update(token, value);
    }

    updateIncrement(
        token: ContextToken<number>,
        settings?: IncrementSettings,
    ): IContext {
        return this.current.updateIncrement(token, settings);
    }

    updateDecrement(
        token: ContextToken<number>,
        settings?: DecrementSettings,
    ): IContext {
        return this.current.updateDecrement(token, settings);
    }

    updatePush<TValue>(
        token: ContextToken<Array<TValue>>,
        ...values: Array<NoInfer<TValue>>
    ): IContext {
        return this.current.updatePush(token, ...values);
    }

    remove<TValue>(token: ContextToken<TValue>): IContext {
        return this.current.remove(token);
    }

    when(
        condition: Lazyable<boolean>,
        ...invocables: Array<Invocable<[context: IContext], IContext>>
    ): IContext {
        return this.current.when(condition, ...invocables);
    }

    private snapshot(): ICopyableContext {
        const currentContext = this.executionContextStorage.get();
        if (currentContext === null) {
            return new Context(new Map());
        }
        return currentContext.copy();
    }

    run<TValue>(invocable: Invocable<[], TValue>): TValue {
        return this.executionContextStorage.run(this.snapshot(), () => {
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
                this.snapshot(),
                this.executionContextStorage,
            );
        }
        return new IterableWithContext(
            iterable,
            this.snapshot(),
            this.executionContextStorage,
        );
    }

    bind<TArgs extends Array<unknown>, TReturn>(
        fn: Invocable<[...args: TArgs], TReturn>,
    ): InvocableFn<[...args: TArgs], TReturn> {
        const context = this.snapshot();
        return (...args: TArgs): TReturn => {
            return this.executionContextStorage.run(context, () => {
                return callInvocable(fn, ...args);
            });
        };
    }
}
