/**
 * @module FileStorage
 */
import type {
    FileDownloadUrlSettings,
    FileMetadata,
    FileUploadUrlSettings,
    IFile,
    WritableFileContent,
    WritableFileStream,
} from "@/file-storage/contracts/file.contract.js";
import type {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    IHttpFileCollection,
    IHttpFile,
} from "@/http-router/contracts/_module-exports.js";
import type { OneOrMore } from "@/utilities/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/file-storage/contracts"`
 * @group Contracts
 */
export type IFileFactory = {
    create(key: string): IFile;
};

/**
 * IMPORT_PATH: `"eridu-tech/file-storage/contracts"`
 * @group Contracts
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
    getSignedDownloadUrl(
        key: string,
        settings?: FileDownloadUrlSettings,
    ): Promise<string>;
};

/**
 * IMPORT_PATH: `"eridu-tech/file-storage/contracts"`
 * @group Contracts
 */
export type IWritableFileStorage = {
    /**
     * @throws {UnableToPutFileError} If the file storage adapter fails with an unexpected error while writing the file
     */
    put(key: string, content: WritableFileContent): Promise<void>;

    /**
     * @throws {UnableToPutStreamFileError} If the file storage adapter fails with an unexpected error while writing the file stream
     */
    putStream(key: string, stream: WritableFileStream): Promise<void>;

    /**
     * @throws {UnableToCopyFileError} If the file storage adapter fails with an unexpected error while copying the file
     */
    copy(source: string, destination: string): Promise<boolean>;

    /**
     * @throws {KeyNotFoundFileError}
     * @throws {UnableToCopyFileError} If the file storage adapter fails with an unexpected error while copying the file
     */
    copyOrFail(source: string, destination: string): Promise<void>;

    /**
     * @throws {UnableToMoveFileError} If the file storage adapter fails with an unexpected error while moving the file
     */
    move(source: string, destination: string): Promise<boolean>;

    /**
     * @throws {KeyNotFoundFileError}
     * @throws {UnableToMoveFileError} If the file storage adapter fails with an unexpected error while moving the file
     */
    moveOrFail(source: string, destination: string): Promise<void>;

    /**
     * @throws {UnableToGetSignedUploadUrlFileError} If the file storage adapter fails with an unexpected error while generating the signed upload URL
     */
    getSignedUploadUrl(
        key: string,
        settings?: FileUploadUrlSettings,
    ): Promise<string>;

    /**
     * Saves one or more uploaded HTTP files.
     *
     * Each file is stored under its {@link IHttpFile | `IHttpFile`} `name` along with its `contentType` and `fileSize`, overwriting any existing file with the same key.
     *
     * @param httpFiles A single HTTP file, or an iterable of HTTP files such as an {@link IHttpFileCollection | `IHttpFileCollection`}
     * @throws {UnableToPutStreamFileError} If the file storage adapter fails with an unexpected error while writing a file
     */
    saveHttpFiles(httpFiles: OneOrMore<IHttpFile>): Promise<void>;

    /**
     * @throws {UnableToRemoveByPrefixFileError} If the file storage adapter fails with an unexpected error while removing the files
     */
    clear(): Promise<void>;

    /**
     * @throws {UnableToRemoveManyFileError} If the file storage adapter fails with an unexpected error while removing the files
     */
    removeMany(files: OneOrMore<string>): Promise<void>;
};

/**
 * IMPORT_PATH: `"eridu-tech/file-storage/contracts"`
 * @group Contracts
 */
export type IFileStorageBase = IReadableFileStorage & IWritableFileStorage;

/**
 * The `IFileStorage` contract defines a way for managing files independent of the underlying technology.
 * It commes with more convient methods compared to `IFileStorageAdapter`.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/contracts"`
 * @group Contracts
 */
export type IFileStorage = IFileStorageBase & IFileFactory;
