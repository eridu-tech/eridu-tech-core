/**
 * @module HttpRouter
 */

import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { IContext } from "@/execution-context/contracts/execution-context.contract.js";
import type {
    StringInputs,
    CoercibleStringInputs,
    MultiStringInputs,
    CoercibleMultiStringInputs,
    FileInputs,
    RawFormData,
} from "@/http-router/contracts/_shared.js";
import type { IHttpReqFiles } from "@/http-router/contracts/http-req-files.contract.js";
import type {
    HttpMethod,
    IHttpReq,
} from "@/http-router/contracts/http-req.contract.js";
import type { ProxyResolverSettings } from "@/utilities/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyHttpReq}.
 *
 * `get` is invoked to obtain the underlying request on every access.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Derivables
 */
export type ProxyHttpReqSettings = ProxyResolverSettings<IHttpReq>;

/**
 * An {@link IHttpReq} that delegates to the request returned by `get`.
 *
 * This class can be used as a container proxy or execution context.
 *
 * Every property and method forwards to the request resolved at the time of
 * the call, so the proxy always uses the current request.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Derivables
 */
export class ProxyHttpReq implements IHttpReq {
    readonly #settings: ProxyHttpReqSettings;

    constructor(settings: ProxyHttpReqSettings) {
        this.#settings = settings;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<unknown> {
        yield* this.#settings.get();
    }

    get signal(): AbortSignal {
        return this.#settings.get().signal;
    }

    get method(): HttpMethod {
        return this.#settings.get().method;
    }

    get url(): string {
        return this.#settings.get().url;
    }

    get context(): IContext {
        return this.#settings.get().context;
    }

    cookies(): StringInputs;
    cookies<TCookies extends CoercibleStringInputs>(
        schema: StandardSchemaV1<StringInputs, TCookies>,
    ): TCookies;
    cookies(
        schema?: StandardSchemaV1<StringInputs, CoercibleStringInputs>,
    ): CoercibleStringInputs {
        if (schema === undefined) {
            return this.#settings.get().cookies();
        }
        return this.#settings.get().cookies(schema);
    }

    json<TJSon = unknown>(
        schema?: StandardSchemaV1<unknown, TJSon>,
    ): Promise<TJSon> {
        return this.#settings.get().json(schema);
    }

    params(): StringInputs;
    params<TParams extends CoercibleStringInputs>(
        schema: StandardSchemaV1<StringInputs, TParams>,
    ): TParams;
    params(
        schema?: StandardSchemaV1<StringInputs, CoercibleStringInputs>,
    ): CoercibleStringInputs {
        if (schema === undefined) {
            return this.#settings.get().params();
        }
        return this.#settings.get().params(schema);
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
        if (schema === undefined) {
            return this.#settings.get().searchParams();
        }
        return this.#settings.get().searchParams(schema);
    }

    headers(): StringInputs;
    headers<THeaders extends CoercibleStringInputs>(
        schema: StandardSchemaV1<StringInputs, THeaders>,
    ): THeaders;
    headers(
        schema?: StandardSchemaV1<StringInputs, CoercibleStringInputs>,
    ): CoercibleStringInputs {
        if (schema === undefined) {
            return this.#settings.get().headers();
        }
        return this.#settings.get().headers(schema);
    }

    fields(): Promise<MultiStringInputs>;
    fields<TFields extends CoercibleMultiStringInputs>(
        schema: StandardSchemaV1<MultiStringInputs, TFields>,
    ): Promise<TFields>;
    fields(
        schema?: StandardSchemaV1<
            MultiStringInputs,
            CoercibleMultiStringInputs
        >,
    ): Promise<CoercibleMultiStringInputs> {
        if (schema === undefined) {
            return this.#settings.get().fields();
        }
        return this.#settings.get().fields(schema);
    }

    files<TFiles extends FileInputs>(
        schema?: TFiles,
    ): Promise<IHttpReqFiles<Extract<keyof TFiles, string>>> {
        return this.#settings.get().files(schema);
    }

    formData(): Promise<RawFormData> {
        return this.#settings.get().formData();
    }

    text(): Promise<string> {
        return this.#settings.get().text();
    }

    bytes(): Promise<Uint8Array> {
        return this.#settings.get().bytes();
    }

    arrayBuffer(): Promise<ArrayBuffer> {
        return this.#settings.get().arrayBuffer();
    }

    get readableStream(): ReadableStream<unknown> | null {
        return this.#settings.get().readableStream;
    }

    blob(): Promise<Blob> {
        return this.#settings.get().blob();
    }

    get webReq(): Request {
        return this.#settings.get().webReq;
    }
}
