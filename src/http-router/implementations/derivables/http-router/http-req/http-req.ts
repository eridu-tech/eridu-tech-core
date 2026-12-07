/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/**
 * @module HttpRouter
 */

import { Context } from "@/execution-context/implementations/derivables/execution-context/context.js";
import { getCookies } from "@/http-router/implementations/derivables/http-router/http-req/get-cookies.js";
import { getFields } from "@/http-router/implementations/derivables/http-router/http-req/get-fields.js";
import { getHeaders } from "@/http-router/implementations/derivables/http-router/http-req/get-headers.js";
import { getHttpFileCollections } from "@/http-router/implementations/derivables/http-router/http-req/get-http-file-collections.js";
import { getJson } from "@/http-router/implementations/derivables/http-router/http-req/get-json.js";
import { getParams } from "@/http-router/implementations/derivables/http-router/http-req/get-params.js";
import { getRawFormData } from "@/http-router/implementations/derivables/http-router/http-req/get-raw-form-data.js";
import { getSearchParams } from "@/http-router/implementations/derivables/http-router/http-req/get-search-params.js";
import { HttpReqFiles } from "@/http-router/implementations/derivables/http-router/http-req/http-req-files.js";
import { resolveFileInputs } from "@/http-router/implementations/derivables/http-router/http-req/resolve-file-inputs.js";
import { TestHttpReqBuilder } from "@/http-router/implementations/derivables/http-router/http-req/test-http-req-builder.js";
import { validateFiles } from "@/http-router/implementations/derivables/http-router/http-req/validate-files.js";
import { removeUndefinedProperties } from "@/utilities/_module-exports.js";

import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { IContext } from "@/execution-context/contracts/_module-exports.js";
import type {
    HttpMethod,
    IHttpReq,
    RawFormData,
    MultiStringInputs,
    StringInputs,
    CoercibleStringInputs,
    CoercibleMultiStringInputs,
    FileInputs,
    IHttpReqFiles,
} from "@/http-router/contracts/_module-exports.js";

/**
 * @internal
 */
export type FromWebReqSettings = {
    /**
     * @internal
     */
    internalRawParams?: StringInputs;

    /**
     * @internal
     */
    internalContext?: IContext;
};

/**
 * @internal
 */
const CONTEXT_SYMBOL = Symbol("REQUEST_CONTEXT");

/**
 * @internal
 */
function attachContext(request: Request, context: IContext): Request {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    (request as any)[CONTEXT_SYMBOL] = context;
    return request;
}

/**
 * @internal
 */
export function readContext(request: Request): IContext | undefined {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-argument
    return Context.copy((request as any)[CONTEXT_SYMBOL]);
}

/**
 * The default implementation of {@link IHttpReq}.
 *
 * Provides typed access to all request data sources — JSON body, form fields,
 * path parameters, query parameters, headers, and the raw body.
 *
 * Use {@link HttpReq.fromWebReq} to create an instance from a standard Web API `Request` object.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Implementations
 */
export class HttpReq implements IHttpReq {
    /**
     * Creates an `HttpReq` instance from a standard Web API `Request` object.
     *
     * @param settings - The request to wrap and its pre-resolved path parameters.
     * @returns A new `IHttpReq` instance wrapping the request.
     */
    static fromWebReq(
        request: Request,
        /**
         * @internal
         */
        settings: FromWebReqSettings = {},
    ): IHttpReq {
        const {
            internalRawParams = {},
            internalContext = new Context(new Map()),
        } = settings;
        return new HttpReq(request, internalContext, internalRawParams);
    }

    /**
     * Starts building a request with synthetic data for testing.
     *
     * Unlike {@link HttpReq.fromWebReq}, this does not need a real Web API
     * `Request`. It returns a {@link TestHttpReqBuilder} for the given URL,
     * pre-set to `GET`; use its chainable methods to add the hostname, path
     * parameters, search parameters, headers, cookies, and body, then call
     * `build()` to get the `IHttpReq`.
     *
     * @param url - The request path (e.g. `"/users/:id"`).
     * @returns A builder for the test request.
     */
    static test(url: string): TestHttpReqBuilder {
        return TestHttpReqBuilder.create(url);
    }

    readonly #request: Request;
    readonly #rawParamsData: StringInputs;
    readonly #context: IContext;

    /**
     * @internal
     */
    constructor(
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

    #formData: Promise<FormData> | null = null;

    async #ensureFormData(): Promise<FormData> {
        if (this.#formData === null) {
            // eslint-disable-next-line @typescript-eslint/no-deprecated
            this.#formData = this.#request.formData();
            return this.#formData;
        }
        return this.#formData;
    }

    async formData(): Promise<RawFormData> {
        return getRawFormData(await this.#ensureFormData());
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
        return getFields(await this.#ensureFormData(), schema);
    }

    async files<TFiles extends FileInputs>(
        schema?: TFiles,
    ): Promise<IHttpReqFiles<Extract<keyof TFiles, string>>> {
        const fileCollections = removeUndefinedProperties(
            getHttpFileCollections(await this.#ensureFormData()),
        );
        if (schema !== undefined) {
            validateFiles(resolveFileInputs(schema), fileCollections);
        }
        return new HttpReqFiles(fileCollections);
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
        return attachContext(this.#request, this.context);
    }
}
