/**
 * @module HttpRouter
 */

import { LazyFile } from "@/lazy-file/lazy-file.js";

import type { MultipartKeyValue } from "@/http-router/implementations/middlewares/with-temp-file-storage/collect-multipart-fields.js";

/**
 * @internal
 */
export class ParsedMultipartFormData extends FormData {
    readonly #multipartFields: Array<MultipartKeyValue>;

    constructor(multipartFields: Array<MultipartKeyValue>) {
        super();
        this.#multipartFields = multipartFields;
    }

    static #toFormDataEntryValue(
        value: unknown,
        filename: string = "blob",
    ): string | LazyFile {
        if (typeof value === "string") {
            return value;
        }
        if (value instanceof File) {
            return value as LazyFile;
        }
        if (value instanceof Blob) {
            return new LazyFile(
                {
                    byteLength: value.size,
                    stream: value.stream(),
                },
                filename,
                {
                    type: value.type,
                    lastModified: Date.now(),
                },
            );
        }
        return String(value);
    }

    override append: FormData["set"] = (name, value, filename) => {
        this.#multipartFields.push([
            name,
            ParsedMultipartFormData.#toFormDataEntryValue(value, filename),
        ]);
    };

    override set: FormData["set"] = (name, value, filename) => {
        const entry: MultipartKeyValue = [
            name,
            ParsedMultipartFormData.#toFormDataEntryValue(value, filename),
        ];
        const firstIndex = this.#multipartFields.findIndex(
            ([entryName]) => entryName === name,
        );

        if (firstIndex === -1) {
            this.#multipartFields.push(entry);
            return;
        }

        this.#multipartFields[firstIndex] = entry;
        for (
            let index = this.#multipartFields.length - 1;
            index > firstIndex;
            index--
        ) {
            if (this.#multipartFields[index]?.[0] === name) {
                this.#multipartFields.splice(index, 1);
            }
        }
    };

    override get: FormData["get"] = (name) => {
        const entry = this.#multipartFields.find(
            ([entryName]) => entryName === name,
        );
        return entry?.[1] ?? null;
    };

    override getAll: FormData["getAll"] = (name) => {
        return this.#multipartFields
            .filter(([entryName]) => entryName === name)
            .map(([_, value]) => value);
    };

    override has: FormData["has"] = (name) => {
        return this.#multipartFields.some(([entryName]) => entryName === name);
    };

    override delete: FormData["delete"] = (name) => {
        for (
            let index = this.#multipartFields.length - 1;
            index >= 0;
            index--
        ) {
            if (this.#multipartFields[index]?.[0] === name) {
                this.#multipartFields.splice(index, 1);
            }
        }
    };

    override forEach: FormData["forEach"] = (callbackfn, thisArg) => {
        for (const [name, value] of this.#multipartFields) {
            callbackfn.call(thisArg, value, name, this);
        }
    };

    override keys: FormData["keys"] = () => {
        const keys = this.#multipartFields.map(([name]) => name);
        return keys[Symbol.iterator]() as unknown as ReturnType<
            FormData["keys"]
        >;
    };

    override values: FormData["values"] = () => {
        const values = this.#multipartFields.map(([_, value]) => value);
        return values[Symbol.iterator]() as unknown as ReturnType<
            FormData["values"]
        >;
    };

    override entries: FormData["entries"] = () => {
        const entries = this.#multipartFields.map(
            ([name, value]): [string, string | File] => [name, value],
        );
        return entries[Symbol.iterator]() as unknown as ReturnType<
            FormData["entries"]
        >;
    };

    override [Symbol.iterator]: FormData[typeof Symbol.iterator] = () => {
        return this.entries();
    };
}
