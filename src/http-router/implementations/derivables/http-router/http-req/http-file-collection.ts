/**
 * @module HttpRouter
 */

import { IndexOutOfBoundFileHttpError } from "@/http-router/contracts/_module-exports.js";

import type {
    IHttpFileCollection,
    IHttpFile,
} from "@/http-router/contracts/_module-exports.js";

/**
 * @internal
 */
export class HttpFileCollection implements IHttpFileCollection {
    readonly #fieldName: string;
    readonly #files: Array<IHttpFile>;

    constructor(fieldName: string, files: Array<IHttpFile>) {
        this.#fieldName = fieldName;
        this.#files = files;
    }

    get(index: number): IHttpFile | null {
        return this.#files[index] ?? null;
    }

    getOrFail(index: number): IHttpFile {
        const file = this.get(index);
        if (file === null) {
            throw IndexOutOfBoundFileHttpError.create(this.#fieldName, index);
        }
        return file;
    }

    first(): IHttpFile | null {
        return this.get(0);
    }

    firstOrFail(): IHttpFile {
        return this.getOrFail(0);
    }

    size(): number {
        return this.#files.length;
    }

    isEmpty(): boolean {
        return this.size() === 0;
    }

    *[Symbol.iterator](): Iterator<IHttpFile> {
        yield* this.#files;
    }
}
