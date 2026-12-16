/**
 * @module DI
 */

import { tokenToString } from "@/execution-context/contracts/execution-context.contract.js";

import type { DiToken } from "@/di/contracts/container.contract.js";

/**
 * Error thrown by `resolveOrFail()` when the service is not registered.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Errors
 */
export class ServiceNotFoundDiError extends Error {
    /**
     * Creates a new `ServiceNotFoundDiError` for the given token.
     *
     * @param token - The token that could not be resolved.
     * @param cause - The underlying error, if any.
     */
    static create(token: DiToken, cause?: unknown): ServiceNotFoundDiError {
        return new ServiceNotFoundDiError(
            `Failed to resolve service "${tokenToString(token)}".`,
            token,
            cause,
        );
    }

    /**
     * The token that could not be resolved.
     */
    public readonly token: DiToken;

    /**
     * Note: Do not instantiate `ServiceNotFoundDiError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(message: string, token: DiToken, cause?: unknown) {
        super(message, { cause });
        this.name = ServiceNotFoundDiError.name;
        this.token = token;
    }
}

/**
 * Error thrown when a registration method is called after the container is
 * initialized.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Errors
 */
export class LateRegistrationDiError extends Error {
    /**
     * Creates a new `LateRegistrationDiError`.
     *
     * @param method - The method that was called too late.
     * @param cause - The underlying error, if any.
     */
    static create(method: string, cause?: unknown): LateRegistrationDiError {
        return new LateRegistrationDiError(
            `Cannot call "${method}" after the container has been initialized.`,
            method,
            cause,
        );
    }

    /**
     * The method that was called too late.
     */
    public readonly method: string;

    /**
     * Note: Do not instantiate `LateRegistrationDiError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(message: string, method: string, cause?: unknown) {
        super(message, { cause });
        this.name = LateRegistrationDiError.name;
        this.method = method;
    }
}

/**
 * Error thrown when a service is created from a dependency token marked as
 * forbidden.
 *
 * Tokens are marked as forbidden with `forbid()`, which is test tooling.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Errors
 */
export class ForbiddenDepDiError extends Error {
    /**
     * Creates a new `ForbiddenDepDiError` for the forbidden token.
     *
     * @param token - The forbidden dependency token.
     * @param cause - The underlying error, if any.
     */
    static create(token: DiToken, cause?: unknown): ForbiddenDepDiError {
        return new ForbiddenDepDiError(
            `Cannot use forbidden dependency "${tokenToString(token)}".`,
            token,
            cause,
        );
    }

    /**
     * The forbidden dependency token.
     */
    public readonly token: DiToken;

    /**
     * Note: Do not instantiate `ForbiddenDepDiError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(message: string, token: DiToken, cause?: unknown) {
        super(message, { cause });
        this.name = ForbiddenDepDiError.name;
        this.token = token;
    }
}

/**
 * Error thrown when a container validation check fails.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Errors
 */
export class ValidationDiError extends Error {
    /**
     * Creates a new `ValidationDiError` with the given message.
     *
     * @param message - The validation failure message.
     * @param cause - The underlying error, if any.
     */
    static create(message: string, cause?: unknown): ValidationDiError {
        return new ValidationDiError(message, cause);
    }

    /**
     * Note: Do not instantiate `ValidationDiError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(message: string, cause?: unknown) {
        super(message, { cause });
        this.name = ValidationDiError.name;
    }
}
