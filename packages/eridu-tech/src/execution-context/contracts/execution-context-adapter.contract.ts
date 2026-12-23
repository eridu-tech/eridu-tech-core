/**
 * @module ExecutionContext
 */

import type { InvocableFn } from "@/utilities/impl/core/_module-exports.js";

/**
 * Contract for storing and restoring execution context values.
 *
 * Implementations provide runtime-specific isolation (e.g. `AsyncLocalStorage`
 * in Node.js or thread-local storage).
 *
 * @typeParam TValue - The stored context value type.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/contracts"`
 * @group Contracts
 */
export type IExecutionContextAdapter<TValue = unknown> = {
    /**
     * Returns the current context value, or `null` when no context is active.
     */
    get(): TValue | null;

    /**
     * Runs `fn` with `context` active and restores the previous value afterwards.
     *
     * @param context - The context value to set for the call.
     * @param fn - The function to run with `context` active.
     * @returns The return value of `fn`.
     */
    run<TReturn>(context: TValue, fn: InvocableFn<[], TReturn>): TReturn;
};
