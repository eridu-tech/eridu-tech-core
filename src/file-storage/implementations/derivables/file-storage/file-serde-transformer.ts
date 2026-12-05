/**
 * @module FileStorage
 */

import {
    File,
    FILE_CLASS_TAG,
} from "@/file-storage/implementations/derivables/file-storage/file.js";
import { isInternalSerdeIdentifiable } from "@/utilities/_module-exports.js";

import type {
    IFile,
    IFileStorageBase,
} from "@/file-storage/contracts/_module-exports.js";
import type { ISerializedFile } from "@/file-storage/implementations/derivables/file-storage/file.js";
import type { ISerdeTransformer } from "@/serde/contracts/_module-exports.js";
import type { OneOrMore } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export type FileSerdeTransformerSettings = {
    defaultContentDisposition: string | null;
    defaultContentEncoding: string | null;
    defaultCacheControl: string | null;
    defaultContentLanguage: string | null;
    fileStorageBase: IFileStorageBase;
    serializationId?: string;
};

/**
 * @internal
 */
export class FileSerdeTransformer implements ISerdeTransformer<
    IFile,
    ISerializedFile
> {
    readonly #fileStorageBase: IFileStorageBase;
    readonly #serializationId: string;
    readonly #defaultContentDisposition: string | null;
    readonly #defaultContentEncoding: string | null;
    readonly #defaultCacheControl: string | null;
    readonly #defaultContentLanguage: string | null;

    constructor(settings: FileSerdeTransformerSettings) {
        const {
            fileStorageBase,
            serializationId,
            defaultCacheControl,
            defaultContentDisposition,
            defaultContentEncoding,
            defaultContentLanguage,
        } = settings;

        this.#fileStorageBase = fileStorageBase;
        this.#serializationId = serializationId ?? "";
        this.#defaultCacheControl = defaultCacheControl;
        this.#defaultContentDisposition = defaultContentDisposition;
        this.#defaultContentEncoding = defaultContentEncoding;
        this.#defaultContentLanguage = defaultContentLanguage;
    }

    get name(): OneOrMore<string> {
        return ["file", this.#serializationId].filter((str) => str !== "");
    }

    isApplicable(value: unknown): value is IFile {
        if (!isInternalSerdeIdentifiable(value)) {
            return false;
        }
        if (value.internalClassTag() !== FILE_CLASS_TAG) {
            return false;
        }

        const isSerlizationIdMathcing =
            this.#serializationId === value.internalSerializationId();

        return isSerlizationIdMathcing;
    }

    deserialize(serializedValue: ISerializedFile): File {
        const { key } = serializedValue;

        return new File({
            defaultCacheControl: this.#defaultCacheControl,
            defaultContentDisposition: this.#defaultContentDisposition,
            defaultContentEncoding: this.#defaultContentEncoding,
            defaultContentLanguage: this.#defaultContentLanguage,
            fileStorage: this.#fileStorageBase,
            key,
            serializationId: this.#serializationId,
        });
    }

    serialize(deserializedValue: File): ISerializedFile {
        return File.internalSerialize(deserializedValue);
    }
}
