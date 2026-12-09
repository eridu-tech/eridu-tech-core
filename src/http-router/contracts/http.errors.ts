/**
 * @module HttpRouter
 */

import type { HttpErrorStatus } from "@/http-router/contracts/http-status.js";
import type { InferInstance } from "@/utilities/_module-exports.js";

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

/**
 * The error is thrown when a temp file can't be found in the temp file storage
 * adapter it was written to.
 *
 * Stored temp files are removed by `ITempFileStorageAdapter.clear()`, so a file that was written
 * earlier can be gone by the time it's read.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Errors
 */
export class TempFileNotFoundHttpError extends Error {
    static create(
        fileName: string,
        cause?: unknown,
    ): TempFileNotFoundHttpError {
        return new TempFileNotFoundHttpError(
            fileName,
            `Temp file "${fileName}" is not found`,
            cause,
        );
    }

    /**
     * Note: Do not instantiate `TempFileNotFoundHttpError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly fileName: string,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = TempFileNotFoundHttpError.name;
    }
}

/**
 * The error is thrown when a `multipart/form-data` request can't be parsed by
 * the `withTempFileStorage` middleware.
 *
 * The original parser error is preserved in the `cause` property.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Errors
 */
export class MultipartParsingHttpError extends Error {
    static create(cause?: unknown): MultipartParsingHttpError {
        return new MultipartParsingHttpError(
            "Unable to parse multipart request",
            cause,
        );
    }

    /**
     * Note: Do not instantiate `MultipartParsingHttpError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(message: string, cause?: unknown) {
        super(message, { cause });
        this.name = MultipartParsingHttpError.name;
    }
}

/**
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Errors
 */
export const HTTP_ERRORS = {
    Http: HttpError,
    IndexOutOfBoundFile: IndexOutOfBoundFileHttpError,
    NotFoundFile: NotFoundFileHttpError,
    ValidationFile: ValidationFileHttpError,
    TempFileNotFound: TempFileNotFoundHttpError,
    MultipartParsing: MultipartParsingHttpError,
} as const;

/**
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Errors
 */
export type AllHttpErrors = InferInstance<
    (typeof HTTP_ERRORS)[keyof typeof HTTP_ERRORS]
>;

/**
 * Checks whether a value is one of the HTTP router errors.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Errors
 */
export function isHttpError(value: unknown): value is AllHttpErrors {
    for (const errorClass of Object.values(HTTP_ERRORS)) {
        if (value instanceof errorClass) {
            return true;
        }
    }
    return false;
}
