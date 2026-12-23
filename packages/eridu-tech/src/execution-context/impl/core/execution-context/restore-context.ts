/**
 * @module ExecutionContext
 */

import type {
    ContextEntry,
    IExecutionContext,
} from "@/execution-context/contracts/_module-exports.js";
import type { InvocableFn } from "@/utilities/impl/core/_module-exports.js";

/**
 * Restores serialized context entries into `executionContext` for the duration
 * of `scope`, replacing any context inherited from the current scope.
 *
 * @internal
 */
export function restoreContext<TValue>(
    serializedContext: Array<ContextEntry>,
    executionContext: IExecutionContext,
    scope: InvocableFn<[], TValue>,
): TValue {
    return executionContext.run(() => {
        executionContext.clear();
        for (const [contextToken, value] of serializedContext) {
            executionContext.put(contextToken, value);
        }
        return scope();
    });
}
