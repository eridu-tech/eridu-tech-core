/**
 * @module HttpRouter
 */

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
export class TempFileNotFoundError extends Error {
    static create(fileName: string, cause?: unknown): TempFileNotFoundError {
        return new TempFileNotFoundError(
            fileName,
            `Temp file "${fileName}" is not found`,
            cause,
        );
    }

    /**
     * Note: Do not instantiate `TempFileNotFoundError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(
        readonly fileName: string,
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = TempFileNotFoundError.name;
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
export class MultipartParsingError extends Error {
    static create(cause?: unknown): MultipartParsingError {
        return new MultipartParsingError(
            "Unable to parse multipart request",
            cause,
        );
    }

    /**
     * Note: Do not instantiate `MultipartParsingError` directly via the constructor. Use the static `create()` factory method instead.
     * The constructor remains public only to maintain compatibility with errorPolicy types and prevent type errors.
     * @internal
     */
    constructor(message: string, cause?: unknown) {
        super(message, { cause });
        this.name = MultipartParsingError.name;
    }
}
