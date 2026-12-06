/**
 * @module HttpRouter
 */

import { NotFoundFileHttpError } from "@/http-router/contracts/_module-exports.js";

import type {
    IHttpFileCollection,
    IHttpReqFiles,
} from "@/http-router/contracts/_module-exports.js";
import type { RawHttpFileCollections } from "@/http-router/implementations/derivables/http-router/http-req/get-http-file-collections.js";

/**
 * @internal
 */
export class HttpReqFiles<
    TFields extends string,
> implements IHttpReqFiles<TFields> {
    readonly #fileCollection: RawHttpFileCollections;

    constructor(fileCollections: RawHttpFileCollections) {
        this.#fileCollection = fileCollections;
    }

    *[Symbol.iterator](): Iterator<
        [field: TFields, fileCollection: IHttpFileCollection]
    > {
        for (const [field, collection] of Object.entries(
            this.#fileCollection,
        )) {
            if (collection === undefined) {
                continue;
            }

            yield [field as TFields, collection];
        }
    }

    get(field: TFields): IHttpFileCollection | null {
        return this.#fileCollection[field] ?? null;
    }

    getOrFail(field: TFields): IHttpFileCollection {
        const collection = this.get(field);
        if (collection === null) {
            throw NotFoundFileHttpError.create(field);
        }
        return collection;
    }

    has(field: TFields): boolean {
        return this.get(field) !== null;
    }
}
