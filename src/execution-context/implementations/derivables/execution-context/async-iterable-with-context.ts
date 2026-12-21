/**
 * @module ExecutionContext
 */

import type {
    IContext,
    IExecutionContextAdapter,
} from "@/execution-context/contracts/_module-exports.js";

/**
 * @internal
 */
function asyncIteratorWithContext<TValue>(
    iterator: AsyncIterator<TValue>,
    context: IContext,
    executionContextStorage: IExecutionContextAdapter<IContext>,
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
 * Wraps an async iterable so each iteration step runs with the captured context.
 *
 * @internal
 */
export class AsyncIterableWithContext<TValue> implements AsyncIterable<TValue> {
    readonly #iterable: AsyncIterable<TValue>;
    readonly #context: IContext;
    readonly #executionContextStorage: IExecutionContextAdapter<IContext>;

    constructor(
        iterable: AsyncIterable<TValue>,
        context: IContext,
        executionContextStorage: IExecutionContextAdapter<IContext>,
    ) {
        this.#iterable = iterable;
        this.#context = context;
        this.#executionContextStorage = executionContextStorage;
    }

    [Symbol.asyncIterator](): AsyncIterator<TValue> {
        const isInScope = this.#executionContextStorage.get() !== null;
        if (isInScope) {
            return this.#iterable[Symbol.asyncIterator]();
        }
        return asyncIteratorWithContext(
            this.#iterable[Symbol.asyncIterator](),
            this.#context,
            this.#executionContextStorage,
        );
    }
}
