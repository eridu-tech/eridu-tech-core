/**
 * @module HttpRouter
 */

import { Context } from "@/execution-context/implementations/derivables/execution-context/context.js";
import { TO_BYTES } from "@/file-size/contracts/_module-exports.js";
import { HttpError } from "@/http-router/contracts/_module-exports.js";
import { HttpFileCollection } from "@/http-router/implementations/derivables/http-router/http-file-collection.js";
import { HttpFile } from "@/http-router/implementations/derivables/http-router/http-file.js";
import { buildTestBody } from "@/http-router/implementations/derivables/http-router/http-req/build-test-body.js";
import { buildTestHeaders } from "@/http-router/implementations/derivables/http-router/http-req/build-test-headers.js";
import { buildTestUrl } from "@/http-router/implementations/derivables/http-router/http-req/build-test-url.js";
import { getCookies } from "@/http-router/implementations/derivables/http-router/http-req/get-cookies.js";
import { getHeaders } from "@/http-router/implementations/derivables/http-router/http-req/get-headers.js";
import { getJson } from "@/http-router/implementations/derivables/http-router/http-req/get-json.js";
import { getParams } from "@/http-router/implementations/derivables/http-router/http-req/get-params.js";
import { getSearchParams } from "@/http-router/implementations/derivables/http-router/http-req/get-search-params.js";
import {
    callInvocable,
    isInvocable,
    resolveOneOrMore,
    validate,
} from "@/utilities/_module-exports.js";

import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { IContext } from "@/execution-context/contracts/_module-exports.js";
import type {
    HttpMethod,
    IHttpFile,
    IHttpReq,
    RawFormData,
    MultiStringInputs,
    StringInputs,
    CoercibleStringInputs,
    CoercibleMultiStringInputs,
    FileInputs,
    HttpReqFiles,
    IHttpFileCollection,
    StaticFileDef,
    DynamicFileDef,
} from "@/http-router/contracts/_module-exports.js";
import type { OneOrArray } from "@/utilities/_module-exports.js";

/**
 * Configuration for creating an {@link HttpReq} from a standard Web API `Request`.
 *
 * Bundles the raw `Request` object with optional validation schemas and
 * pre-resolved path parameters so the resulting `HttpReq` can apply
 * type-safe validation on demand.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Implementations
 */
export type FromWebReqSettings = {
    /**
     * The raw Web API `Request` object to wrap.
     */
    request: Request;

    /**
     * @internal
     */
    _rawParams?: StringInputs;
};

/**
 * A variant of {@link TestReqBody} representing a JSON request body.
 *
 * Use this when you want to simulate an `application/json` payload
 * in tests. The `data` field accepts any value; it will be serialized
 * via `JSON.stringify` when the test {@link HttpReq} is constructed.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Implementations
 */
export type TestReqJsonBody = {
    type: "application/json";
    data: unknown;
};

/**
 * A variant of {@link TestReqBody} representing a URL-encoded form body.
 *
 * Use this when you want to simulate an
 * `application/x-www-form-urlencoded` payload in tests. The `data`
 * field is a {@link StringInputs} record of form field name/value pairs.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Implementations
 */
export type TestReqUrlEncodedBody = {
    type: "application/x-www-form-urlencoded";
    data: StringInputs;
};

/**
 * A variant of {@link TestReqBody} representing a multipart form data body.
 *
 * Use this when you want to simulate a `multipart/form-data` payload
 * in tests. The `data` object may contain:
 * - `fields` — a {@link StringInputs} record of form field name/value pairs.
 * - `files` — a record mapping file field names to {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/ArrayBuffer | ArrayBuffer}
 *   instances representing raw file content.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Implementations
 */
export type TestReqMultipartFormDataBody = {
    type: "multipart/form-data";
    data: {
        fields?: StringInputs;
        /**
         * A record mapping file field names to their raw content.
         * Accepts a single `ArrayBuffer` for single-file fields or
         * `ArrayBuffer[]` for multi-file fields.
         */
        files?: Partial<Record<string, OneOrArray<ArrayBuffer>>>;
    };
};

/**
 * A variant of {@link TestReqBody} representing a custom/opaque request body.
 *
 * Use this when you want to simulate an arbitrary payload that does not
 * fit into the JSON, URL-encoded, or multipart categories. The `data`
 * field is passed through as-is when the test {@link HttpReq} is constructed.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Implementations
 */
export type TestReqCustom = {
    type: "custom";
    data: unknown;
};

/**
 * A discriminated union representing the body of an HTTP request for
 * testing purposes.
 *
 * Each variant maps to a content type, allowing the body data to be
 * typed according to the selected format.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Implementations
 */
export type TestReqBody =
    | TestReqJsonBody
    | TestReqUrlEncodedBody
    | TestReqMultipartFormDataBody
    | TestReqCustom;

/**
 * Configuration for creating an {@link HttpReq} instance for testing purposes.
 *
 * Allows you to construct a fully synthetic HTTP request by providing
 * mock values for every request data source — path parameters, search
 * parameters, headers, cookies, and body — along with optional validation
 * schemas. This is the primary way to create an {@link IHttpReq} in unit
 * tests without needing a real Web API `Request` object.
 *
 * @typeParam TReqJson - The type of the parsed JSON body.
 * @typeParam TReqFields - The type of the parsed form fields.
 * @typeParam TReqParams - The type of the parsed path parameters.
 * @typeParam TReqSearchParams - The type of the parsed query parameters.
 * @typeParam TReqHeaders - The type of the parsed headers.
 * @typeParam TFiles - The expected file upload definitions.
 * @typeParam TCookieData - A record mapping cookie names to their value types.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Implementations
 */
export type TestReqSettings = {
    method: HttpMethod;

    /**
     * @default "https://test.local"
     */
    hostname?: string;

    url: string;

    /**
     * Mock path parameters (e.g. `{ id: "42" }` for a route like `/users/:id`).
     */
    params?: StringInputs;

    /**
     * Mock query/search parameters (e.g. `{ page: "1", tags: ["a", "b"] }`).
     */
    searchParams?: MultiStringInputs;

    /**
     * Mock HTTP request headers.
     */
    headers?: StringInputs;

    /**
     * Mock cookie values.
     */
    cookies?: StringInputs;

    /**
     * Mock request body, structured by content type.
     *
     * Use the discriminated union variants to specify JSON, URL-encoded
     * form data, multipart form data (with optional file uploads), or a
     * custom payload.
     */
    body?: TestReqBody;

    context?: IContext;
};

/**
 * The default implementation of {@link IHttpReq}.
 *
 * Provides typed access to all request data sources — JSON body, form fields,
 * path parameters, query parameters, headers, and the raw body.
 *
 * Use {@link HttpReq.fromWebReq} to create an instance from a standard Web API `Request` object.
 *
 * @typeParam TReqMethod - The HTTP method type.
 * @typeParam TReqJson - The type of the parsed JSON body.
 * @typeParam TReqFields - The type of the parsed form fields.
 * @typeParam TReqParams - The type of the parsed path parameters.
 * @typeParam TReqSearchParams - The type of the parsed query parameters.
 * @typeParam TReqHeaders - The type of the parsed headers.
 * @typeParam TFiles - The expected file upload definitions.
 * @typeParam TCookieData - A record mapping cookie names to their value types.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Implementations
 */
export class HttpReq implements IHttpReq {
    /**
     * Creates an `HttpReq` instance from a standard Web API `Request` object.
     *
     * @param req - The source `Request` object.
     * @returns A new `IHttpReq` instance wrapping the request.
     */
    static fromWebReq(settings: FromWebReqSettings): IHttpReq {
        const { request, _rawParams = {} } = settings;
        return new HttpReq(request, new Context(new Map()), _rawParams);
    }

    /**
     * Creates an `HttpReq` instance with synthetic data for testing.
     *
     * Unlike {@link HttpReq.fromWebReq}, this method does not require a
     * real Web API `Request` object. Instead, you provide mock values for
     * path parameters, search parameters, headers, cookies, and body
     * through {@link TestReqSettings}. The resulting `HttpReq` behaves
     * identically to one created from a real request, including validation
     * support.
     *
     * @param settings - Configuration for the test request, including mock
     *   data and optional validation schemas.
     * @returns A new `IHttpReq` instance suitable for testing.
     */
    static test(settings: TestReqSettings): IHttpReq {
        const {
            method,
            hostname = "https://test.local",
            url,
            params = {},
            searchParams = {},
            headers = {},
            cookies = {},
            body,
            context = new Context(new Map()),
        } = settings;

        const finalUrl = buildTestUrl(hostname, url, searchParams);

        const finalHeaders = buildTestHeaders(headers, cookies);

        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        const finalBody = buildTestBody(finalHeaders, body);

        const request = new Request(finalUrl, {
            headers: finalHeaders,
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            body: finalBody,
            method,
        });

        return new HttpReq(request, context, params);
    }

    readonly #request: Request;
    readonly #rawParamsData: StringInputs;
    readonly #context: IContext;

    private constructor(
        request: Request,
        context: IContext,
        rawParamsData: StringInputs,
    ) {
        this.#request = request;
        this.#rawParamsData = rawParamsData;
        this.#context = context;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<unknown> {
        if (this.#request.body) {
            yield* this.#request.body;
        }
    }

    #text: Promise<string> | null = null;

    text(): Promise<string> {
        if (this.#text === null) {
            this.#text = this.#request.text();
        }
        return this.#text;
    }

    get readableStream(): ReadableStream<unknown> | null {
        return this.#request.body;
    }

    get signal(): AbortSignal {
        return this.#request.signal;
    }

    get context(): IContext {
        return this.#context;
    }

    cookies(): StringInputs;
    cookies<TCookies extends CoercibleStringInputs>(
        schema: StandardSchemaV1<StringInputs, TCookies>,
    ): TCookies;
    cookies(
        schema?: StandardSchemaV1<StringInputs, CoercibleStringInputs>,
    ): CoercibleStringInputs {
        return getCookies(this.#request.headers.get("Cookie"), schema);
    }

    get method(): HttpMethod {
        return this.#request.method;
    }

    get url(): string {
        return this.#request.url;
    }

    #json: Promise<unknown> | null = null;

    #ensureJson(): Promise<unknown> {
        if (this.#json === null) {
            this.#json = this.#request.json();
        }
        return this.#json;
    }

    json(): Promise<unknown>;
    json<TJSon>(schema: StandardSchemaV1<unknown, TJSon>): Promise<TJSon>;
    async json(schema?: StandardSchemaV1): Promise<unknown> {
        return getJson(await this.#ensureJson(), schema);
    }

    #rawFormDataPromise: Promise<FormData> | null = null;

    async #getRawFormDataPromise(): Promise<FormData> {
        if (this.#rawFormDataPromise === null) {
            // eslint-disable-next-line @typescript-eslint/no-deprecated
            this.#rawFormDataPromise = this.#request.formData();
            return this.#rawFormDataPromise;
        }
        return this.#rawFormDataPromise;
    }

    async formData(): Promise<RawFormData> {
        // eslint-disable-next-line @typescript-eslint/no-deprecated
        const formData = await this.#getRawFormDataPromise();
        const result: Record<
            string,
            OneOrArray<string> | OneOrArray<IHttpFile>
        > = {};
        const seen = new Set<string>();
        for (const [key, value] of formData.entries()) {
            if (seen.has(key)) {
                continue;
            }
            seen.add(key);
            const values = formData.getAll(key);
            if (typeof value !== "string") {
                if (values.length === 1) {
                    result[key] = new HttpFile(value) satisfies IHttpFile;
                } else {
                    result[key] = (values as Array<File>).map(
                        (f) => new HttpFile(f),
                    ) satisfies Array<IHttpFile>;
                }
                continue;
            }
            if (values.length === 1) {
                result[key] = value;
            } else {
                result[key] = values as Array<string>;
            }
        }
        return result;
    }

    async #rawFields(): Promise<MultiStringInputs> {
        return Object.fromEntries(
            Object.entries(await this.formData()).filter(
                (item): item is [string, OneOrArray<string>] => {
                    const [_key, value] = item;
                    const isString = typeof value === "string";
                    const arrayOfStrings =
                        Array.isArray(value) &&
                        value.every((subItem) => typeof subItem === "string");
                    return isString || arrayOfStrings;
                },
            ),
        );
    }

    fields(): Promise<MultiStringInputs>;
    fields<TFields extends CoercibleMultiStringInputs>(
        schema: StandardSchemaV1<MultiStringInputs, TFields>,
    ): Promise<TFields>;
    async fields(
        schema?: StandardSchemaV1<
            MultiStringInputs,
            CoercibleMultiStringInputs
        >,
    ): Promise<CoercibleMultiStringInputs> {
        const fields = await this.#rawFields();
        if (schema === undefined) {
            return fields;
        }
        return await validate(schema, fields);
    }

    async #rawFiles(): Promise<Array<[string, OneOrArray<IHttpFile>]>> {
        return Object.entries(await this.formData()).filter(
            (item): item is [string, OneOrArray<IHttpFile>] => {
                const [_key, value] = item;
                const isHttpFile = typeof value !== "string";
                const arrayOfHttpFiles =
                    Array.isArray(value) &&
                    value.every((subItem) => typeof subItem !== "string");
                return isHttpFile || arrayOfHttpFiles;
            },
        );
    }

    async #rawFileCollections(): Promise<HttpReqFiles> {
        const rawFiles = await this.#rawFiles();
        return Object.fromEntries(
            rawFiles.map<[string, IHttpFileCollection]>(([key, files]) => {
                return [
                    key,
                    new HttpFileCollection(key, resolveOneOrMore(files)),
                ];
            }),
        );
    }

    static #validateFileSize(
        staticFileDef: StaticFileDef,
        collection: IHttpFileCollection,
    ): string | null {
        if (staticFileDef.fileSize !== undefined) {
            for (const item of collection) {
                if (item.fileSize.lte(staticFileDef.fileSize)) {
                    continue;
                }

                return `File "${item.name}" is ${String(
                    item.fileSize.toBytes(),
                )} bytes which exceeds the maximum allowed size of ${String(
                    staticFileDef.fileSize[TO_BYTES](),
                )} bytes.`;
            }
        }

        return null;
    }

    static #validateContentType(
        staticFileDef: StaticFileDef,
        collection: IHttpFileCollection,
    ): string | null {
        if (staticFileDef.contentType !== undefined) {
            for (const item of collection) {
                if (item.contentType === staticFileDef.contentType) {
                    continue;
                }

                return `File "${item.name}" has content type "${item.contentType}", but expected "${staticFileDef.contentType}".`;
            }
        }

        return null;
    }

    static #validateName(
        staticFileDef: StaticFileDef,
        collection: IHttpFileCollection,
    ): string | null {
        if (staticFileDef.name !== undefined) {
            for (const item of collection) {
                if (
                    staticFileDef.name instanceof RegExp &&
                    staticFileDef.name.test(item.name)
                ) {
                    continue;
                }

                return `File "${item.name}" does not match the required name pattern "${String(staticFileDef.name)}".`;
            }
        }

        return null;
    }

    static #validateFileAmount(
        staticFileDef: StaticFileDef,
        collection: IHttpFileCollection,
    ): string | null {
        if (
            staticFileDef.max !== undefined &&
            collection.size() > staticFileDef.max
        ) {
            return `Expected at most ${String(
                staticFileDef.max,
            )} files, but received ${String(collection.size())}.`;
        }

        const min =
            staticFileDef.min ?? (staticFileDef.optional === true ? 0 : 1);
        if (collection.size() < min) {
            const required = `${String(min)} file${min === 1 ? "" : "s"}`;
            return `Expected at least ${required}, but received ${String(
                collection.size(),
            )}.`;
        }

        return null;
    }

    static #staticFileDefToDynamic(
        staticFileDef: StaticFileDef,
    ): DynamicFileDef {
        return (collection) => {
            const results = [
                HttpReq.#validateFileAmount(staticFileDef, collection),
                HttpReq.#validateFileSize(staticFileDef, collection),
                HttpReq.#validateContentType(staticFileDef, collection),
                HttpReq.#validateName(staticFileDef, collection),
            ];

            for (const result of results) {
                if (typeof result === "string") {
                    return result;
                }
            }

            return null;
        };
    }
    #resolveFileInputDefs(
        schema: FileInputs,
    ): Partial<Record<string, DynamicFileDef>> {
        return Object.fromEntries(
            Object.entries(schema).map<[string, DynamicFileDef | undefined]>(
                (item) => {
                    const [field, def] = item;
                    if (isInvocable(def)) {
                        return [field, def];
                    }
                    if (def === undefined) {
                        return [field, def];
                    }
                    return [field, HttpReq.#staticFileDefToDynamic(def)];
                },
            ),
        );
    }

    files(): Promise<HttpReqFiles>;
    files<TFiles extends FileInputs>(
        schema: TFiles,
    ): Promise<HttpReqFiles<TFiles>>;
    async files(schema?: FileInputs): Promise<HttpReqFiles> {
        const fileCollections = await this.#rawFileCollections();
        if (schema === undefined) {
            return fileCollections;
        }
        const resolvedSchema = this.#resolveFileInputDefs(schema);
        HttpReq.#validateFileCollections(resolvedSchema, fileCollections);
        const fields = Object.keys(schema);
        return Object.fromEntries(
            Object.entries(fileCollections).filter(([field]) => {
                return fields.includes(field);
            }),
        );
    }

    static #validateFileCollections(
        resolvedSchema: Partial<Record<string, DynamicFileDef>>,
        fileCollections: Record<string, IHttpFileCollection>,
    ): void {
        for (const [field, collectionSchema] of Object.entries(
            resolvedSchema,
        )) {
            if (collectionSchema === undefined) {
                continue;
            }

            const collection =
                fileCollections[field] ?? new HttpFileCollection(field, []);

            const errorMessage = callInvocable(collectionSchema, collection);
            if (typeof errorMessage === "string") {
                throw HttpError.create({
                    status: "400",
                    message: errorMessage,
                });
            }
        }
    }

    params(): StringInputs;
    params<TParams extends CoercibleStringInputs>(
        schema: StandardSchemaV1<StringInputs, TParams>,
    ): TParams;
    params(
        schema?: StandardSchemaV1<StringInputs, CoercibleStringInputs>,
    ): CoercibleStringInputs {
        return getParams(this.#rawParamsData, schema);
    }

    searchParams(): MultiStringInputs;
    searchParams<TSearchParams extends CoercibleMultiStringInputs>(
        schema: StandardSchemaV1<MultiStringInputs, TSearchParams>,
    ): TSearchParams;
    searchParams(
        schema?: StandardSchemaV1<
            MultiStringInputs,
            CoercibleMultiStringInputs
        >,
    ): CoercibleStringInputs {
        return getSearchParams(this.#request.url, schema);
    }

    headers(): StringInputs;
    headers<THeaders extends CoercibleStringInputs>(
        schema: StandardSchemaV1<StringInputs, THeaders>,
    ): THeaders;
    headers(
        schema?: StandardSchemaV1<StringInputs, CoercibleStringInputs>,
    ): CoercibleStringInputs {
        return getHeaders(this.#request.headers, schema);
    }

    #arrayBuffer: Promise<ArrayBuffer> | null = null;

    arrayBuffer(): Promise<ArrayBuffer> {
        if (this.#arrayBuffer === null) {
            this.#arrayBuffer = this.#request.arrayBuffer();
        }
        return this.#arrayBuffer;
    }

    #bytes: Promise<Uint8Array> | null = null;

    bytes(): Promise<Uint8Array> {
        if (this.#bytes === null) {
            this.#bytes = this.#request.bytes();
        }
        return this.#bytes;
    }

    #blob: Promise<Blob> | null = null;

    blob(): Promise<Blob> {
        if (this.#blob === null) {
            this.#blob = this.#request.blob();
        }
        return this.#blob;
    }

    get webReq(): Request {
        return this.#request;
    }
}
