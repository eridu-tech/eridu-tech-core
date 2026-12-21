/**
 * @module ExecutionContext
 */

import type { ContextToken } from "@/execution-context/contracts/execution-context.contract.js";

/**
 * Error thrown when a context value is not found (e.g. by `getOrFail()`).
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/contracts"`
 */
export class NotFoundExecutionContextError extends Error {
    /**
     * Creates an error for the missing token.
     *
     * @param token - The missing token.
     * @param cause - Optional underlying error.
     */
    static create(
        token: ContextToken,
        cause?: unknown,
    ): NotFoundExecutionContextError {
        return new NotFoundExecutionContextError(
            `Execution context token "${String(token.contextKey)}" was not found`,
            cause,
        );
    }

    /**
     * Use {@link create} instead of calling the constructor directly.
     *
     * @internal
     */
    constructor(message: string, cause?: unknown) {
        super(message, { cause });
        this.name = NotFoundExecutionContextError.name;
    }
}
