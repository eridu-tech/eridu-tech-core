/**
 * @module ExecutionContext
 */

import type {
    ContextEntry,
    IContext,
} from "@/execution-context/contracts/_module-exports.js";

/**
 * Returns the serializable entries of `context`.
 *
 * @internal
 */
export function serializeContext(context: IContext): Array<ContextEntry> {
    return [...context].filter(([contextToken]) => {
        return contextToken.serializable;
    });
}
