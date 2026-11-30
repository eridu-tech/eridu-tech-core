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
export class IterableWithContext<TValue> implements Iterable<TValue> {
    readonly #iterable: Iterable<TValue>;
    readonly #context: ICopyableContext;
    readonly #executionContextStorage: IExecutionContextAdapter<ICopyableContext>;

    constructor(
        iterable: Iterable<TValue>,
        context: ICopyableContext,
        executionContextStorage: IExecutionContextAdapter<ICopyableContext>,
    ) {
        this.#iterable = iterable;
        this.#context = context;
        this.#executionContextStorage = executionContextStorage;
    }

    [Symbol.iterator](): Iterator<TValue> {
        return iteratorWithContext(
            this.#iterable[Symbol.iterator](),
            this.#context,
            this.#executionContextStorage,
        );
    }
}
