/**
 * @module HttpRouter
 */

import type { HttpErrorStatus } from "@/http-router/contracts/http-status.js";

/**
 * Settings for creating an {@link HttpError}.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Errors
 */
export type HttpErrorSettings = {
    /** The HTTP error status code (4xx or 5xx). */
    status: HttpErrorStatus;

    /** A human-readable error message. */
    message: string;

    /**
     * Arbitrary data to attach to the error (e.g. validation issues).
     */
    details?: unknown;

    /**
     * Headers to set on the HTTP response when the router serializes the error
     * (e.g. `{ "Retry-After": "30" }`).
     */
    headers?: Partial<Record<string, string>>;

    /** The underlying error cause, if any. */
    cause?: unknown;
};

/**
 * Represents an HTTP error with a typed status code.
 *
 * Use the static {@link HttpError.create} factory method to instantiate.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Errors
 */
export class HttpError extends Error {
    /**
     * Creates a new `HttpError` from the given settings.
     *
     * @param settings - The error configuration (status, message, details, headers, cause).
     */
    static create(settings: HttpErrorSettings): HttpError {
        return new HttpError(settings);
    }

    /**
     * Headers set on the HTTP response when the router serializes the error.
     */
    public readonly headers: Partial<Record<string, string>>;

    /**
     * Arbitrary data attached to the error (e.g. validation issues).
     */
    public readonly details: unknown;

    /**
     * The HTTP error status code (4xx or 5xx).
     */
    public readonly status: HttpErrorStatus;

    /**
     * Note: Do not instantiate `HttpError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(settings: HttpErrorSettings) {
        const { status, message, details, headers = {}, cause } = settings;

        super(message, { cause });

        this.headers = headers;
        this.details = details;
        this.name = HttpError.name;
        this.status = status;
    }
}

/**
 * The error is thrown when a file at a given index does not exist in the file
 * collection it was requested from.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Errors
 */
export class IndexOutOfBoundFileHttpError extends Error {
    static create(
        fieldName: string,
        index: number,
        cause?: unknown,
    ): IndexOutOfBoundFileHttpError {
        return new IndexOutOfBoundFileHttpError(
            fieldName,
            index,
            `No file exists at index ${String(index)} for field "${fieldName}".`,
            cause,
        );
    }

    /**
     * Note: Do not instantiate `IndexOutOfBoundFileHttpError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly fieldName: string,
        readonly index: number,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = IndexOutOfBoundFileHttpError.name;
    }
}

/**
 * The error is thrown when a request has no file collection for the requested
 * file field.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Errors
 */
export class NotFoundFileHttpError extends Error {
    static create(fieldName: string, cause?: unknown): NotFoundFileHttpError {
        return new NotFoundFileHttpError(
            fieldName,
            `File field "${fieldName}" is not found.`,
            cause,
        );
    }

    /**
     * Note: Do not instantiate `NotFoundFileHttpError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly fieldName: string,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = NotFoundFileHttpError.name;
    }
}

/**
 * The error is thrown when the uploaded files fail their field definitions.
 *
 * Each entry of {@link results} maps the failed field name to its error
 * message.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Errors
 */
export class ValidationFileHttpError extends Error {
    static create(
        results: Partial<Record<string, string>>,
        cause?: unknown,
    ): ValidationFileHttpError {
        return new ValidationFileHttpError(
            results,
            "A file validation error occurred:",
            cause,
        );
    }

    /**
     * Note: Do not instantiate `ValidationFileHttpError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly results: Partial<Record<string, string>>,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = ValidationFileHttpError.name;
    }
}
