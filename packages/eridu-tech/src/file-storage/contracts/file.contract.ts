import type { IFileSize } from "@/file-size/contracts/_module-exports.js";
import type { FileSize } from "@/file-size/impl/core/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";

/**
 * Configuration settings for generating signed download URLs.
 */
export type FileDownloadUrlSettings = {
    /**
     * Time-to-live (TTL) duration for the signed URL.
     * The URL will only be valid for this duration before requiring re-signing.
     *
     * @default TimeSpan.fromMinutes(10)
     */
    ttl?: ITimeSpan;

    /**
     * MIME type to include in the download response headers.
     * Controls how the browser handles the file (e.g., display inline or download as attachment).
     * If not specified, the content type will be inferred from the file key.
     *
     * @default null (inferred from file extension)
     */
    contentType?: string | null;

    /**
     * Content-Disposition header value for controlling download behavior.
     * Set to 'attachment' to force download, 'inline' to display in browser.
     * If not specified, defaults to null (browser decides based on content type).
     *
     * @default null
     */
    contentDisposition?: string | null;
};

/**
 * Configuration settings for generating signed upload URLs.
 */
export type FileUploadUrlSettings = {
    /**
     * Time-to-live (TTL) duration for the signed URL.
     * The URL will only be valid for this duration before requiring re-signing.
     *
     * @default TimeSpan.fromMinutes(10)
     */
    ttl?: ITimeSpan;

    /**
     * MIME type restriction for uploads using this URL.
     * Only files matching this content type will be accepted for upload.
     * If not specified, any content type is allowed.
     *
     * @default null (no content type restriction)
     */
    contentType?: string | null;
};

/**
 * Metadata information about a stored file.
 * Contains versioning, type, size, and modification tracking information.
 */
export type FileMetadata = {
    /**
     * Entity tag (ETag) for cache invalidation and version tracking.
     * Changes whenever the file content is updated.
     */
    etag: string;

    /**
     * MIME type of the file (e.g., 'application/json', 'image/png', 'text/plain').
     * Determines how the file should be interpreted and processed.
     */
    contentType: string;

    /**
     * Size of the file in bytes.
     */
    fileSize: FileSize;

    /**
     * Timestamp of when the file was last modified or uploaded.
     */
    updatedAt: Date;
};

/**
 * Read-only interface for accessing file content and metadata.
 * Provides multiple data format settings (text, bytes, streams) and metadata retrieval.
 * All methods follow a pattern of returning null for missing files or throwing errors on OrFail variants.
 */
export type IReadableFile = {
    /**
     * The unique identifier/path for this file in storage.
     */
    readonly key: string;

    /**
     * Retrieves file content as a UTF-8 text string.
     *
     * @returns The file content as text, or null if not found
     * @throws {UnableToGetBytesFileError} If the file storage adapter fails with an unexpected error while reading the file
     */
    getText(): Promise<string | null>;

    /**
     * Retrieves file content as a UTF-8 text string.
     *
     * @returns The file content as text
     * @throws {KeyNotFoundFileError} If the file is not found
     * @throws {UnableToGetBytesFileError} If the file storage adapter fails with an unexpected error while reading the file
     */
    getTextOrFail(): Promise<string>;

    /**
     * Retrieves file content as a Uint8Array (binary data).
     *
     * @returns The file content as bytes, or null if not found
     * @throws {UnableToGetBytesFileError} If the file storage adapter fails with an unexpected error while reading the file
     */
    getBytes(): Promise<Uint8Array | null>;

    /**
     * Retrieves file content as a Uint8Array (binary data).
     *
     * @returns The file content as bytes
     * @throws {KeyNotFoundFileError} If the file is not found
     * @throws {UnableToGetBytesFileError} If the file storage adapter fails with an unexpected error while reading the file
     */
    getBytesOrFail(): Promise<Uint8Array>;

    /**
     * Retrieves file content as an ArrayBuffer (standard JavaScript).
     *
     * @returns The file content as ArrayBuffer, or null if not found
     * @throws {UnableToGetBytesFileError} If the file storage adapter fails with an unexpected error while reading the file
     */
    getArrayBuffer(): Promise<ArrayBuffer | null>;

    /**
     * Retrieves file content as an ArrayBuffer (standard JavaScript).
     *
     * @returns The file content as ArrayBuffer
     * @throws {KeyNotFoundFileError} If the file is not found
     * @throws {UnableToGetBytesFileError} If the file storage adapter fails with an unexpected error while reading the file
     */
    getArrayBufferOrFail(): Promise<ArrayBuffer>;

    /**
     * Retrieves file content as a standard Web Streams API ReadableStream.
     * Suitable for streaming large files without loading entire content into memory.
     *
     * @returns A readable stream, or null if not found
     * @throws {UnableToGetStreamFileError} If the file storage adapter fails with an unexpected error while reading the file stream
     */
    getReadableStream(): Promise<ReadableStream<Uint8Array> | null>;

    /**
     * Retrieves file content as a standard Web Streams API ReadableStream.
     * Suitable for streaming large files without loading entire content into memory.
     *
     * @returns A readable stream
     * @throws {KeyNotFoundFileError} If the file is not found
     * @throws {UnableToGetStreamFileError} If the file storage adapter fails with an unexpected error while reading the file stream
     */
    getReadableStreamOrFail(): Promise<ReadableStream<Uint8Array>>;

    /**
     * Retrieves metadata about the file without downloading its content.
     *
     * @returns File metadata (ETag, content type, size, modification time), or null if not found
     * @throws {UnableToGetMetaDataFileError} If the file storage adapter fails with an unexpected error while reading the file metadata
     */
    getMetadata(): Promise<FileMetadata | null>;

    /**
     * Retrieves metadata about the file without downloading its content.
     *
     * @returns File metadata (ETag, content type, size, modification time)
     * @throws {KeyNotFoundFileError} If the file is not found
     * @throws {UnableToGetMetaDataFileError} If the file storage adapter fails with an unexpected error while reading the file metadata
     */
    getMetadataOrFail(): Promise<FileMetadata>;

    /**
     * Checks if this file exists in storage.
     *
     * @returns true if the file exists, false otherwise
     * @throws {UnableToExistsFileError} If the file storage adapter fails with an unexpected error while checking whether the file exists
     */
    exists(): Promise<boolean>;

    /**
     * Checks if this file does not exist in storage.
     *
     * @returns true if the file does not exist, false if it exists
     * @throws {UnableToExistsFileError} If the file storage adapter fails with an unexpected error while checking whether the file exists
     */
    missing(): Promise<boolean>;

    /**
     * Gets the publicly accessible URL for this file.
     * Only works if the file storage backend supports public file access.
     *
     * @returns The public URL
     * @throws Error if the file is not found or not publicly accessible
     * @throws {UnableToGetPublicUrlFileError} If the file storage adapter fails with an unexpected error while generating the public URL
     */
    getPublicUrl(): Promise<string>;

    /**
     * Generates a signed download URL with optional constraints.
     * The URL will be valid only for the specified TTL and can include content-type/disposition overrides.
     *
     * @param settings - Download URL configuration settings (TTL, content-type, content-disposition)
     * @returns A signed URL
     * @throws Error if the file is not found
     * @throws {UnableToGetSignedDownloadUrlFileError} If the file storage adapter fails with an unexpected error while generating the signed download URL
     */
    getSignedDownloadUrl(settings?: FileDownloadUrlSettings): Promise<string>;
};

/**
 * Accepted file content for write operations.
 * Supports text, binary buffers, and views over binary data.
 */
export type FileContent = string | ArrayBufferLike | ArrayBufferView;

/**
 * Common HTTP header settings shared by content and stream write operations.
 * When a header is omitted the file storage applies its own default values.
 */
export type WritableFileCommonSettings = {
    /**
     * You can explicitly set a custom Content-Type. If one is not provided, it will be inferred from the key. For example, a key ending in .txt (such as key-a.txt) will be assigned text/plain.
     * If the key contains a non-standard extension it will default to application/octet-stream.
     */
    contentType?: string;

    /**
     * Note a default value is always provided. To explicitly unset a field and prevent it from being passed to the underlying adapter, pass in `null`.
     */
    contentLanguage?: string | null;

    /**
     * Note a default value is always provided. To explicitly unset a field and prevent it from being passed to the underlying adapter, pass in `null`.
     */
    contentEncoding?: string | null;

    /**
     * Note a default value is always provided. To explicitly unset a field and prevent it from being passed to the underlying adapter, pass in `null`.
     */
    contentDisposition?: string | null;

    /**
     * Note a default value is always provided. To explicitly unset a field and prevent it from being passed to the underlying adapter, pass in `null`.
     */
    cacheControl?: string | null;
};

/**
 * File content together with optional HTTP header settings for non streaming writes.
 */
export type WritableFileContent = WritableFileCommonSettings & {
    /**
     * The complete file content to write.
     */
    data: FileContent;
};

/**
 * Streamed file content together with optional HTTP header settings.
 */
export type WritableFileStream = WritableFileCommonSettings & {
    /**
     * Async iterable that produces the file content in chunks.
     */
    data: AsyncIterable<FileContent>;

    /**
     * Total size of the streamed content when known in advance.
     *
     * @default null
     */
    fileSize?: IFileSize | null;
};

/**
 * Write contract for a single file handle bound to a storage key.
 */
export type IWritableFile = {
    /**
     * Creates or overwrites this file with the provided content.
     *
     * @throws {UnableToPutFileError} If the file storage adapter fails with an unexpected error while writing the file
     */
    put(content: WritableFileContent): Promise<void>;

    /**
     * Creates or overwrites this file by writing the provided stream of content chunks.
     *
     * @throws {UnableToPutStreamFileError} If the file storage adapter fails with an unexpected error while writing the file stream
     */
    putStream(stream: WritableFileStream): Promise<void>;

    /**
     * Removes this file from storage.
     *
     * @throws {UnableToRemoveManyFileError} If the file storage adapter fails with an unexpected error while removing the file
     */
    remove(): Promise<void>;

    /**
     * Copies this file to the destination key.
     * Overwrites the destination when it already exists.
     *
     * @returns true when this file existed and was copied, false when this file was missing
     * @throws {UnableToCopyFileError} If the file storage adapter fails with an unexpected error while copying the file
     */
    copy(destination: string): Promise<boolean>;

    /**
     * Copies this file to the destination key.
     * Overwrites the destination when it already exists.
     *
     * @throws {KeyNotFoundFileError}
     * @throws {UnableToCopyFileError} If the file storage adapter fails with an unexpected error while copying the file
     */
    copyOrFail(destination: string): Promise<void>;

    /**
     * Moves this file to the destination key.
     * Overwrites the destination when it already exists and removes this file after a successful move.
     *
     * @returns true when this file existed and was moved, false when this file was missing
     * @throws {UnableToMoveFileError} If the file storage adapter fails with an unexpected error while moving the file
     */
    move(destination: string): Promise<boolean>;

    /**
     * Moves this file to the destination key.
     * Overwrites the destination when it already exists and removes this file after a successful move.
     *
     * @throws {KeyNotFoundFileError}
     * @throws {UnableToMoveFileError} If the file storage adapter fails with an unexpected error while moving the file
     */
    moveOrFail(destination: string): Promise<void>;

    /**
     * Generates a signed URL that allows uploading content to this file key.
     * The URL expires after the configured TTL and defaults to ten minutes when no settings are provided.
     *
     * @throws {UnableToGetSignedUploadUrlFileError} If the file storage adapter fails with an unexpected error while generating the signed upload URL
     */
    getSignedUploadUrl(settings?: FileUploadUrlSettings): Promise<string>;
};

/**
 * Complete file handle contract that combines read and write operations for a single key.
 */
export type IFile = IWritableFile & IReadableFile;
