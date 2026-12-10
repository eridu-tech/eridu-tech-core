/**
 * @module HttpRouter
 */

import {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    NotFoundFileHttpError,
} from "@/http-router/contracts/http.errors.js";

import type { IHttpFileCollection } from "@/http-router/contracts/http-file-collection.contract.js";
import type {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    IHttpReq,
} from "@/http-router/contracts/http-req.contract.js";

/**
 * The validated file collections of a request, keyed by file field name and
 * produced by {@link IHttpReq.files | files()}.
 *
 * Iterating it yields `[field, fileCollection]` pairs.
 *
 * @typeParam TFields - The declared file field names.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type IHttpReqFiles<TFields extends string = string> = Iterable<
    [field: TFields, fileCollection: IHttpFileCollection]
> & {
    /**
     * Returns the file collection of the given field, or `null` when the field
     * has no uploaded files.
     *
     * @param field - The name of the file field.
     */
    get(field: TFields): IHttpFileCollection | null;

    /**
     * Returns the file collection of the given field.
     *
     * @param field - The name of the file field.
     * @throws {NotFoundFileHttpError} when the field has no uploaded files.
     */
    getOrFail(field: TFields): IHttpFileCollection;

    /**
     * Whether the given field has uploaded files.
     *
     * @param field - The name of the file field.
     */
    has(field: TFields): boolean;
};
