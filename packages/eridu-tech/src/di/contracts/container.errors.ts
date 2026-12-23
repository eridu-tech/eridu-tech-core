/**
 * @module DI
 */

import type { DiToken } from "@/di/contracts/container.contract.js";
import type { InferInstance } from "@/utilities/contracts/_module-exports.js";

/**
 * Error thrown when a required service is not registered, for example by
 * `resolveOrFail()` or when resolving a listener dependency.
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
            `Failed to resolve service "${String(token.contextKey)}".`,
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
 * Error thrown when lifecycle listener registration or `fork()` is called
 * after the container is initialized.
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
            `Cannot use forbidden dependency "${String(token.contextKey)}".`,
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

/**
 * All DI error classes.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Errors
 */
export const DI_ERRORS = {
    ServiceNotFound: ServiceNotFoundDiError,
    LateRegistration: LateRegistrationDiError,
    ForbiddenDep: ForbiddenDepDiError,
    Validation: ValidationDiError,
} as const;

/**
 * Union of all DI errors.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Errors
 */
export type AllDiErrors = InferInstance<(typeof DI_ERRORS)[keyof typeof DI_ERRORS]>;

/**
 * Returns `true` when `value` is one of the DI errors.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Errors
 */
export function isDiError(value: unknown): value is AllDiErrors {
    for (const errorClass of Object.values(DI_ERRORS)) {
        if (value instanceof errorClass) {
            return true;
        }
    }
    return false;
}
