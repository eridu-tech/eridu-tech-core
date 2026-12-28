import type { InferInstance } from "@/utilities/contracts/_module-exports.js";

/**
 * Error thrown when an encryption operation fails.
 */
export class UnableEncryptError extends Error {
    static create(message: string, cause?: unknown): UnableEncryptError {
        return new UnableEncryptError(message, cause);
    }

    /**
     * Note: Do not instantiate `UnableEncryptError` directly via the constructor. Use the static `create()` factory method instead.
     */
    constructor(message: string, cause?: unknown) {
        super(message, { cause });
        this.name = UnableEncryptError.name;
    }
}

/**
 * Error thrown when a payload cannot be decrypted or fails authentication.
 */
export class UnableDecryptError extends Error {
    static create(message: string, cause?: unknown): UnableDecryptError {
        return new UnableDecryptError(message, cause);
    }

    /**
     * Note: Do not instantiate `UnableDecryptError` directly via the constructor. Use the static `create()` factory method instead.
     */
    constructor(message: string, cause?: unknown) {
        super(message, { cause });
        this.name = UnableDecryptError.name;
    }
}

/**
 * All cipher error classes.
 */
export const CIPHER_ERRORS = {
    UnableEncrypt: UnableEncryptError,
    UnableDecrypt: UnableDecryptError,
} as const;

/**
 * Union of all cipher errors.
 */
export type AllCipherErrors = InferInstance<(typeof CIPHER_ERRORS)[keyof typeof CIPHER_ERRORS]>;

/**
 * Returns `true` when `value` is one of the cipher errors.
 */
export function isCipherError(value: unknown): value is AllCipherErrors {
    for (const errorClass of Object.values(CIPHER_ERRORS)) {
        if (value instanceof errorClass) {
            return true;
        }
    }
    return false;
}
