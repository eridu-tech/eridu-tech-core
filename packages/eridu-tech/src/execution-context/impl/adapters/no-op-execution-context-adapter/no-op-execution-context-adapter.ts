/**
 * @module ExecutionContext
 */

import { callInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { IExecutionContextAdapter } from "@/execution-context/contracts/_module-exports.js";
import type { InvocableFn } from "@/utilities/impl/core/_module-exports.js";

/**
 * Execution context adapter that stores no context.
 *
 * `get()` always returns `null` and `run()` simply invokes the function.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/no-op-execution-context-adapter"`
 * @group Adapters
 */
export class NoOpExecutionContextAdapter<TValue> implements IExecutionContextAdapter<TValue> {
    get(): TValue | null {
        return null;
    }

    run<TReturn>(_context: TValue, fn: InvocableFn<[], TReturn>): TReturn {
        return callInvocable(fn);
    }
}
