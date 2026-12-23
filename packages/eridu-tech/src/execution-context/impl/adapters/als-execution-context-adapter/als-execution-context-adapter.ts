/**
 * @module ExecutionContext
 */

import { AsyncLocalStorage } from "node:async_hooks";

import type { IExecutionContextAdapter } from "@/execution-context/contracts/_module-exports.js";
import type { InvocableFn } from "@/utilities/impl/core/_module-exports.js";

/**
 * Execution context adapter backed by Node.js `AsyncLocalStorage`.
 *
 * Propagates context across async boundaries (promises, callbacks, timers).
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/als-execution-context-adapter"`
 * @group Adapters
 */
export class AlsExecutionContextAdapter<TValue> implements IExecutionContextAdapter<TValue> {
    readonly #als = new AsyncLocalStorage<TValue>();

    get(): TValue | null {
        return this.#als.getStore() ?? null;
    }

    run<TReturn>(context: TValue, fn: InvocableFn<[], TReturn>): TReturn {
        return this.#als.run(context, fn);
    }
}
