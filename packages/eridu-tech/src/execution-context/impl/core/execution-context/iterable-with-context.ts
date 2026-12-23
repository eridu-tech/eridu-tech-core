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
function iteratorWithContext<TValue>(
    iterator: Iterator<TValue>,
    context: IContext,
    executionContextStorage: IExecutionContextAdapter<IContext>,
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
 * Wraps an iterable so each iteration step runs with the captured context.
 *
 * @internal
 */
export class IterableWithContext<TValue> implements Iterable<TValue> {
    readonly #iterable: Iterable<TValue>;
    readonly #context: IContext;
    readonly #executionContextStorage: IExecutionContextAdapter<IContext>;

    constructor(
        iterable: Iterable<TValue>,
        context: IContext,
        executionContextStorage: IExecutionContextAdapter<IContext>,
    ) {
        this.#iterable = iterable;
        this.#context = context;
        this.#executionContextStorage = executionContextStorage;
    }

    [Symbol.iterator](): Iterator<TValue> {
        const isInScope = this.#executionContextStorage.get() !== null;
        if (isInScope) {
            return this.#iterable[Symbol.iterator]();
        }
        return iteratorWithContext(
            this.#iterable[Symbol.iterator](),
            this.#context,
            this.#executionContextStorage,
        );
    }
}
