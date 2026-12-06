/**
 * @module HttpRouter
 */

import {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    NotFoundFileHttpError,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    ValidationFileHttpError,
} from "@/http-router/contracts/http.errors.js";

import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { IContext } from "@/execution-context/contracts/_module-exports.js";
import type {
    StringInputs,
    RawFormData,
    FileInputs,
    MultiStringInputs,
    CoercibleStringInputs,
    CoercibleMultiStringInputs,
} from "@/http-router/contracts/_shared.js";
import type { IHttpFileCollection } from "@/http-router/contracts/http-file-collection.contract.js";
import type {
    StrIntellisense,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    ValidationError,
} from "@/utilities/_module-exports.js";

/**
 * Represents the HTTP request method: common verbs autocomplete, any string is
 * accepted.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type HttpMethod = StrIntellisense<
    | "GET"
    | "DELETE"
    | "POST"
    | "PUT"
    | "HEAD"
    | "PATCH"
    | "OPTIONS"
    | "TRACE"
    | "CONNECT"
>;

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

/**
 * Represents an incoming HTTP request with typed access to all request data.
 *
 * Every data source — body, form fields, files, path params, query params,
 * headers, and cookies — can be read raw, or validated by passing a
 * {@link https://standardschema.dev | Standard Schema} to the method, which
 * then returns the validated value.
 *
 * Also async-iterates the raw body chunks.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type IHttpReq = AsyncIterable<unknown> & {
    /**
     * Aborts when the client disconnects or the request times out. Listen to it
     * to stop long-running work early.
     */
    readonly signal: AbortSignal;

    /**
     * The HTTP method of the request (e.g. `GET`).
     */
    readonly method: HttpMethod;

    /**
     * The full request URL.
     */
    readonly url: string;

    /**
     * The execution context shared by the handler and middleware of the
     * request.
     */
    readonly context: IContext;

    /**
     * Returns the request cookies as a record of cookie name to value.
     */
    cookies(): StringInputs;
    /**
     * Returns the cookies validated by the given schema.
     *
     * @param schema - The schema used to validate the cookies.
     *
     * @throws {ValidationError}
     */
    cookies<TCookies extends CoercibleStringInputs>(
        schema: StandardSchemaV1<StringInputs, TCookies>,
    ): TCookies;

    /**
     * Parses the request body as JSON.
     */
    json(): Promise<unknown>;
    /**
     * Parses the request body and validates it with the given schema.
     *
     * @param schema - The schema used to validate the parsed body.
     *
     * @throws {ValidationError}
     */
    json<TJSon>(schema: StandardSchemaV1<unknown, TJSon>): Promise<TJSon>;

    /**
     * Returns the path parameters as a record of parameter name to value.
     */
    params(): StringInputs;
    /**
     * Returns the path parameters validated by the given schema.
     *
     * @param schema - The schema used to validate the path parameters.
     *
     * @throws {ValidationError}
     */
    params<TParams extends CoercibleStringInputs>(
        schema: StandardSchemaV1<StringInputs, TParams>,
    ): TParams;

    /**
     * Returns the query parameters, with repeated keys as arrays of strings.
     */
    searchParams(): MultiStringInputs;
    /**
     * Returns the query parameters validated by the given schema.
     *
     * @param schema - The schema used to validate the query parameters.
     *
     * @throws {ValidationError}
     */
    searchParams<TSearchParams extends CoercibleMultiStringInputs>(
        schema: StandardSchemaV1<MultiStringInputs, TSearchParams>,
    ): TSearchParams;

    /**
     * Returns the request headers as a record of header name to value.
     */
    headers(): StringInputs;
    /**
     * Returns the request headers validated by the given schema.
     *
     * @param schema - The schema used to validate the headers.
     *
     * @throws {ValidationError}
     */
    headers<THeaders extends CoercibleStringInputs>(
        schema: StandardSchemaV1<StringInputs, THeaders>,
    ): THeaders;

    /**
     * Returns the form fields, with repeated field names as arrays of strings.
     */
    fields(): Promise<MultiStringInputs>;
    /**
     * Returns the form fields validated by the given schema.
     *
     * @param schema - The schema used to validate the form fields.
     *
     * @throws {ValidationError}
     */
    fields<TFields extends CoercibleMultiStringInputs>(
        schema: StandardSchemaV1<MultiStringInputs, TFields>,
    ): Promise<TFields>;

    /**
     * Returns the uploaded files validated against the given definitions as a
     * typed {@link IHttpReqFiles}.
     *
     * Every declared field is validated — required unless `optional` is `true`
     * or `min` is `0` — and only the declared fields are returned; declared
     * fields without an upload are omitted from the result.
     *
     * When the schema is omitted, every form field is returned as a
     * collection without validation (fields that hold no upload have an empty
     * collection). When it is given, uploads to fields that are not declared
     * are rejected.
     *
     * @param schema - The file definitions to validate the uploads with.
     *
     * @throws {ValidationFileHttpError} when an upload fails its definition or
     * a field with uploaded files is not declared.
     */
    files<TFiles extends FileInputs>(
        schema?: TFiles,
    ): Promise<IHttpReqFiles<Extract<keyof TFiles, string>>>;

    /**
     * Returns the raw unparsed `FormData` as a plain object, or `{}` when the
     * request has no form body. Each field is a `string` or an
     * {@link IHttpFile}, or an array of them when the field name repeats.
     */
    formData(): Promise<RawFormData>;

    /**
     * Reads the request body as plain text.
     */
    text(): Promise<string>;

    /**
     * Reads the request body as a `Uint8Array`.
     */
    bytes(): Promise<Uint8Array>;

    /**
     * Reads the request body as an `ArrayBuffer`.
     */
    arrayBuffer(): Promise<ArrayBuffer>;

    /**
     * The request body as a `ReadableStream` for chunked reading, or `null` when
     * there is no body (e.g. `GET`/`HEAD`).
     */
    readonly readableStream: ReadableStream<unknown> | null;

    /**
     * Reads the request body as a `Blob`.
     */
    blob(): Promise<Blob>;

    /**
     * The underlying Web API `Request`, for interop with libraries that expect
     * one, such as [better-auth](https://better-auth.com/).
     */
    readonly webReq: Request;
};
