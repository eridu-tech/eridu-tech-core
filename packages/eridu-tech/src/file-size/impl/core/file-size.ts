import { TO_BYTES } from "@/file-size/contracts/_module-exports.js";

import type { IFileSize } from "@/file-size/contracts/_module-exports.js";
import type { ISerdeTransformer } from "@/serde/contracts/_module-exports.js";
import type { IComparable } from "@/utilities/contracts/_module-exports.js";

/**
 * Serialized form of a {@link FileSize}, holding its size in bytes plus a
 * format version.
 */
export type SerializedFileSize = {
    /**
     * Format version of the serialized data. Always `"1"`.
     */
    version: "1";
    /**
     * File size in bytes.
     */
    fileSizeInBytes: number;
};

/**
 * The `FileSize` class is used for representing file size.
 * `FileSize` class cannot be negative, if you pass negative number it will be converted to 0.
 */
export class FileSize implements IFileSize, IComparable<IFileSize> {
    static readonly serdeTransformer: ISerdeTransformer<FileSize, SerializedFileSize> = {
        name: "eridu-tech/FileSize",
        isApplicable: (value): value is FileSize => {
            return value instanceof FileSize;
        },
        serialize: (deserialized) => {
            return {
                version: "1",
                fileSizeInBytes: deserialized.toBytes(),
            };
        },
        deserialize: (serialized) => {
            return new FileSize(serialized.fileSizeInBytes);
        },
    };

    static #kbInBytes = 1000;
    static #mbInBytes = 1000 * FileSize.#kbInBytes;
    static #gbInBytes = 1000 * FileSize.#mbInBytes;
    static #tbInBytes = 1000 * FileSize.#gbInBytes;
    static #pbInBytes = 1000 * FileSize.#tbInBytes;

    static fromBytes(bytes: number): FileSize {
        return new FileSize(bytes);
    }

    static fromKiloBytes(kiloBytes: number): FileSize {
        return new FileSize(kiloBytes * FileSize.#kbInBytes);
    }

    static fromMegaBytes(megaBytes: number): FileSize {
        return new FileSize(megaBytes * FileSize.#mbInBytes);
    }

    static fromGigaBytes(gigaBytes: number): FileSize {
        return new FileSize(gigaBytes * FileSize.#gbInBytes);
    }

    static fromTeraBytes(teraBytes: number): FileSize {
        return new FileSize(teraBytes * FileSize.#tbInBytes);
    }

    static fromPetaBytes(petaBytes: number): FileSize {
        return new FileSize(petaBytes * FileSize.#pbInBytes);
    }

    static fromFileSize(fileSize: IFileSize): FileSize {
        return new FileSize(fileSize[TO_BYTES]());
    }

    readonly #fileSizeInBytes: number;

    private constructor(fileSizeInBytes: number) {
        this.#fileSizeInBytes = fileSizeInBytes;
        this.#fileSizeInBytes = Math.max(0, this.#fileSizeInBytes);
    }

    [TO_BYTES](): number {
        return this.#fileSizeInBytes;
    }

    equals(value: IFileSize): boolean {
        return value[TO_BYTES]() === this.toBytes();
    }

    gt(value: IFileSize): boolean {
        return value[TO_BYTES]() < this.toBytes();
    }

    gte(value: IFileSize): boolean {
        return value[TO_BYTES]() <= this.toBytes();
    }

    lt(value: IFileSize): boolean {
        return value[TO_BYTES]() > this.toBytes();
    }

    lte(value: IFileSize): boolean {
        return value[TO_BYTES]() >= this.toBytes();
    }

    addBytes(bytes: number): FileSize {
        return new FileSize(this.toBytes() + bytes);
    }

    addKiloBytes(kiloBytes: number): FileSize {
        return this.addBytes(FileSize.#kbInBytes * kiloBytes);
    }

    addMegaBytes(megaBytes: number): FileSize {
        return this.addBytes(FileSize.#mbInBytes * megaBytes);
    }

    addGigaBytes(gigaBytes: number): FileSize {
        return this.addBytes(FileSize.#gbInBytes * gigaBytes);
    }

    addTeraBytes(teraBytes: number): FileSize {
        return this.addBytes(FileSize.#tbInBytes * teraBytes);
    }

    addPetaBytes(petaBytes: number): FileSize {
        return this.addBytes(FileSize.#pbInBytes * petaBytes);
    }

    addFileSize(fileSize: IFileSize): FileSize {
        return this.addBytes(fileSize[TO_BYTES]());
    }

    subtractBytes(bytes: number): FileSize {
        return new FileSize(this.toBytes() - bytes);
    }

    subtractKiloBytes(kiloBytes: number): FileSize {
        return this.subtractBytes(FileSize.#kbInBytes * kiloBytes);
    }

    subtractMegaBytes(megaBytes: number): FileSize {
        return this.subtractBytes(FileSize.#mbInBytes * megaBytes);
    }

    subtractGigaBytes(gigaBytes: number): FileSize {
        return this.subtractBytes(FileSize.#gbInBytes * gigaBytes);
    }

    subtractTeraBytes(teraBytes: number): FileSize {
        return this.subtractBytes(FileSize.#tbInBytes * teraBytes);
    }

    subtractPetaBytes(petaBytes: number): FileSize {
        return this.subtractBytes(FileSize.#pbInBytes * petaBytes);
    }

    subtractFileSize(fileSize: IFileSize): FileSize {
        return this.subtractBytes(fileSize[TO_BYTES]());
    }

    multiply(value: number): FileSize {
        return new FileSize(Math.round(this.toBytes() * value));
    }

    divide(value: number): FileSize {
        return new FileSize(Math.round(this.toBytes() / value));
    }

    toBytes(): number {
        return this[TO_BYTES]();
    }

    toKiloBytes(): number {
        return Math.floor(this.toBytes() / FileSize.#kbInBytes);
    }

    toMegaBytes(): number {
        return Math.floor(this.toBytes() / FileSize.#mbInBytes);
    }

    toGigaBytes(): number {
        return Math.floor(this.toBytes() / FileSize.#gbInBytes);
    }

    toTeraBytes(): number {
        return Math.floor(this.toBytes() / FileSize.#tbInBytes);
    }

    toPetaBytes(): number {
        return Math.floor(this.toBytes() / FileSize.#pbInBytes);
    }
}
