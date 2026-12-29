import type { InferInstance } from "@/utilities/contracts/_module-exports.js";

/**
 * Error thrown when a session key is not found.
 */
export class KeyNotFoundSessionError extends Error {
    static create(message: string, cause?: unknown): KeyNotFoundSessionError {
        return new KeyNotFoundSessionError(message, cause);
    }

    /**
     * Note: Do not instantiate `KeyNotFoundSessionError` directly via the constructor. Use the static `create()` factory method instead.
     */
    constructor(message: string, cause?: unknown) {
        super(message, { cause });
        this.name = KeyNotFoundSessionError.name;
    }
}

/**
 * Error thrown when a session with the given id is not found.
 */
export class SessionNotFoundError extends Error {
    /**
     * Creates an error for the missing session.
     *
     * @param id - The missing session id.
     * @param cause - The underlying error, if any.
     */
    static create(id: string, cause?: unknown): SessionNotFoundError {
        return new SessionNotFoundError(`Session "${id}" is not found`, cause);
    }

    /**
     * Note: Do not instantiate `SessionNotFoundError` directly via the constructor. Use the static `create()` factory method instead.
     */
    constructor(message: string, cause?: unknown) {
        super(message, { cause });
        this.name = SessionNotFoundError.name;
    }
}

/**
 * All session error classes.
 */
export const SESSION_ERRORS = {
    KeyNotFound: KeyNotFoundSessionError,
    SessionNotFound: SessionNotFoundError,
} as const;

/**
 * Union of all session errors.
 */
export type AllSessionError = InferInstance<(typeof SESSION_ERRORS)[keyof typeof SESSION_ERRORS]>;

/**
 * Returns `true` when `value` is one of the session errors.
 */
export function isSessionError(value: unknown): value is AllSessionError {
    for (const errorClass of Object.values(SESSION_ERRORS)) {
        if (value instanceof errorClass) {
            return true;
        }
    }
    return false;
}
