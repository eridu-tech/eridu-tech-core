import type {
    FileDownloadUrlSettings,
    FileMetadata,
    FileUploadUrlSettings,
    IFile,
    WritableFileContent,
    WritableFileStream,
} from "@/file-storage/contracts/file.contract.js";
import type { OneOrMore } from "@/utilities/impl/core/_module-exports.js";

/**
 * Factory contract that creates {@link IFile | `IFile`} handles bound to a storage key.
 */
export type IFileFactory = {
    /**
     * Creates a file handle for the given key.
     * The handle does not touch the underlying storage until one of its methods is called.
     *
     * @param key - The file identifier in storage
     * @returns A file handle bound to the key
     */
    create(key: string): IFile;
};

/**
 * Read only file storage contract for retrieving content, metadata, and URLs by key.
 * Methods without the OrFail suffix return null when the file is missing, while the OrFail variants throw {@link KeyNotFoundFileError} instead.
 */
export type IReadableFileStorage = {
    /**
     * Retrieves file content as a UTF-8 text string.
     *
     * @returns The file content as text, or null if not found
     * @throws {UnableToGetBytesFileError} If the file storage adapter fails with an unexpected error while reading the file
     */
    getText(key: string): Promise<string | null>;

    /**
     * Retrieves file content as a UTF-8 text string.
     *
     * @returns The file content as text
     * @throws {KeyNotFoundFileError} If the file is not found
     * @throws {UnableToGetBytesFileError} If the file storage adapter fails with an unexpected error while reading the file
     */
    getTextOrFail(key: string): Promise<string>;

    /**
     * Retrieves file content as a Uint8Array (binary data).
     *
     * @returns The file content as bytes, or null if not found
     * @throws {UnableToGetBytesFileError} If the file storage adapter fails with an unexpected error while reading the file
     */
    getBytes(key: string): Promise<Uint8Array | null>;

    /**
     * Retrieves file content as a Uint8Array (binary data).
     *
     * @returns The file content as bytes
     * @throws {KeyNotFoundFileError} If the file is not found
     * @throws {UnableToGetBytesFileError} If the file storage adapter fails with an unexpected error while reading the file
     */
    getBytesOrFail(key: string): Promise<Uint8Array>;

    /**
     * Retrieves file content as an ArrayBuffer (standard JavaScript).
     *
     * @returns The file content as ArrayBuffer, or null if not found
     * @throws {UnableToGetBytesFileError} If the file storage adapter fails with an unexpected error while reading the file
     */
    getArrayBuffer(key: string): Promise<ArrayBuffer | null>;

    /**
     * Retrieves file content as an ArrayBuffer (standard JavaScript).
     *
     * @returns The file content as ArrayBuffer
     * @throws {KeyNotFoundFileError} If the file is not found
     * @throws {UnableToGetBytesFileError} If the file storage adapter fails with an unexpected error while reading the file
     */
    getArrayBufferOrFail(key: string): Promise<ArrayBuffer>;

    /**
     * Retrieves file content as a standard Web Streams API ReadableStream.
     * Suitable for streaming large files without loading entire content into memory.
     *
     * @returns A readable stream, or null if not found
     * @throws {UnableToGetStreamFileError} If the file storage adapter fails with an unexpected error while reading the file stream
     */
    getReadableStream(key: string): Promise<ReadableStream<Uint8Array> | null>;

    /**
     * Retrieves file content as a standard Web Streams API ReadableStream.
     * Suitable for streaming large files without loading entire content into memory.
     *
     * @returns A readable stream
     * @throws {KeyNotFoundFileError} If the file is not found
     * @throws {UnableToGetStreamFileError} If the file storage adapter fails with an unexpected error while reading the file stream
     */
    getReadableStreamOrFail(key: string): Promise<ReadableStream<Uint8Array>>;

    /**
     * Retrieves metadata about the file without downloading its content.
     *
     * @returns File metadata (ETag, content type, size, modification time), or null if not found
     * @throws {UnableToGetMetaDataFileError} If the file storage adapter fails with an unexpected error while reading the file metadata
     */
    getMetadata(key: string): Promise<FileMetadata | null>;

    /**
     * Retrieves metadata about the file without downloading its content.
     *
     * @returns File metadata (ETag, content type, size, modification time)
     * @throws {KeyNotFoundFileError} If the file is not found
     * @throws {UnableToGetMetaDataFileError} If the file storage adapter fails with an unexpected error while reading the file metadata
     */
    getMetadataOrFail(key: string): Promise<FileMetadata>;

    /**
     * Checks if this file exists in storage.
     *
     * @returns true if the file exists, false otherwise
     * @throws {UnableToExistsFileError} If the file storage adapter fails with an unexpected error while checking whether the file exists
     */
    exists(key: string): Promise<boolean>;

    /**
     * Checks if this file does not exist in storage.
     *
     * @returns true if the file does not exist, false if it exists
     * @throws {UnableToExistsFileError} If the file storage adapter fails with an unexpected error while checking whether the file exists
     */
    missing(key: string): Promise<boolean>;

    /**
     * Gets the publicly accessible URL for this file.
     * Only works if the file storage backend supports public file access.
     *
     * @returns The public URL
     * @throws Error if the file is not found or not publicly accessible
     * @throws {UnableToGetPublicUrlFileError} If the file storage adapter fails with an unexpected error while generating the public URL
     */
    getPublicUrl(key: string): Promise<string>;

    /**
     * Generates a signed download URL with optional constraints.
     * The URL will be valid only for the specified TTL and can include content-type/disposition overrides.
     *
     * @param settings - Download URL configuration settings (TTL, content-type, content-disposition)
     * @returns A signed URL
     * @throws Error if the file is not found
     * @throws {UnableToGetSignedDownloadUrlFileError} If the file storage adapter fails with an unexpected error while generating the signed download URL
     */
    getSignedDownloadUrl(key: string, settings?: FileDownloadUrlSettings): Promise<string>;
};

/**
 * Write file storage contract for storing, copying, moving, and removing files by key.
 */
export type IWritableFileStorage = {
    /**
     * Creates or overwrites the file at the given key with the provided content.
     *
     * @throws {UnableToPutFileError} If the file storage adapter fails with an unexpected error while writing the file
     */
    put(key: string, content: WritableFileContent): Promise<void>;

    /**
     * Creates or overwrites the file at the given key by writing the provided stream of content chunks.
     *
     * @throws {UnableToPutStreamFileError} If the file storage adapter fails with an unexpected error while writing the file stream
     */
    putStream(key: string, stream: WritableFileStream): Promise<void>;

    /**
     * Copies the file at the source key to the destination key.
     * Overwrites the destination when it already exists.
     *
     * @returns true when the source file existed and was copied, false when the source file was missing
     * @throws {UnableToCopyFileError} If the file storage adapter fails with an unexpected error while copying the file
     */
    copy(source: string, destination: string): Promise<boolean>;

    /**
     * Copies the file at the source key to the destination key.
     * Overwrites the destination when it already exists.
     *
     * @throws {KeyNotFoundFileError}
     * @throws {UnableToCopyFileError} If the file storage adapter fails with an unexpected error while copying the file
     */
    copyOrFail(source: string, destination: string): Promise<void>;

    /**
     * Moves the file at the source key to the destination key.
     * Overwrites the destination when it already exists and removes the source after a successful move.
     *
     * @returns true when the source file existed and was moved, false when the source file was missing
     * @throws {UnableToMoveFileError} If the file storage adapter fails with an unexpected error while moving the file
     */
    move(source: string, destination: string): Promise<boolean>;

    /**
     * Moves the file at the source key to the destination key.
     * Overwrites the destination when it already exists and removes the source after a successful move.
     *
     * @throws {KeyNotFoundFileError}
     * @throws {UnableToMoveFileError} If the file storage adapter fails with an unexpected error while moving the file
     */
    moveOrFail(source: string, destination: string): Promise<void>;

    /**
     * Generates a signed URL that allows uploading content to the given key.
     * The URL expires after the configured TTL and defaults to ten minutes when no settings are provided.
     *
     * @throws {UnableToGetSignedUploadUrlFileError} If the file storage adapter fails with an unexpected error while generating the signed upload URL
     */
    getSignedUploadUrl(key: string, settings?: FileUploadUrlSettings): Promise<string>;

    /**
     * Removes every file in the storage.
     * Silently succeeds when the storage is empty.
     *
     * @throws {UnableToRemoveByPrefixFileError} If the file storage adapter fails with an unexpected error while removing the files
     */
    clear(): Promise<void>;

    /**
     * Removes the specified files. Accepts a single key or an array of keys.
     *
     * @throws {UnableToRemoveManyFileError} If the file storage adapter fails with an unexpected error while removing the files
     */
    removeMany(files: OneOrMore<string>): Promise<void>;
};

/**
 * Combined file storage contract that provides both read and write operations.
 */
export type IFileStorageBase = IReadableFileStorage & IWritableFileStorage;

/**
 * The `IFileStorage` contract defines a way for managing files independent of the underlying technology.
 * It commes with more convient methods compared to `IFileStorageAdapter`.
 */
export type IFileStorage = IFileStorageBase & IFileFactory;
