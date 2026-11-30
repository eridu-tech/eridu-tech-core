/**
 * @module ExecutionContext
 */

import type {
    ICopyableContext,
    IExecutionContextAdapter,
} from "@/execution-context/contracts/_module-exports.js";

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
export class AsyncIterableWithContext<TValue> implements AsyncIterable<TValue> {
    readonly #iterable: AsyncIterable<TValue>;
    readonly #context: ICopyableContext;
    readonly #executionContextStorage: IExecutionContextAdapter<ICopyableContext>;

    constructor(
        iterable: AsyncIterable<TValue>,
        context: ICopyableContext,
        executionContextStorage: IExecutionContextAdapter<ICopyableContext>,
    ) {
        this.#iterable = iterable;
        this.#context = context;
        this.#executionContextStorage = executionContextStorage;
    }

    [Symbol.asyncIterator](): AsyncIterator<TValue> {
        return asyncIteratorWithContext(
            this.#iterable[Symbol.asyncIterator](),
            this.#context,
            this.#executionContextStorage,
        );
    }
}
