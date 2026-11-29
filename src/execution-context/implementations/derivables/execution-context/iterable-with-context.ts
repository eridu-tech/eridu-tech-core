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
