/**
 * @module HttpRouter
 */

import { Context } from "@/execution-context/implementations/derivables/execution-context/context.js";
import { buildTestBody } from "@/http-router/implementations/derivables/http-router/http-req/build-test-body.js";
import { buildTestHeaders } from "@/http-router/implementations/derivables/http-router/http-req/build-test-headers.js";
import { buildTestUrl } from "@/http-router/implementations/derivables/http-router/http-req/build-test-url.js";
import { HttpReq } from "@/http-router/implementations/derivables/http-router/http-req/http-req.js";

import type { IContext } from "@/execution-context/contracts/_module-exports.js";
import type {
    HttpMethod,
    IHttpReq,
    MultiStringInputs,
    StringInputs,
} from "@/http-router/contracts/_module-exports.js";
import type {
    TestReqBody,
    TestReqMultipartFormDataBody,
} from "@/http-router/implementations/derivables/http-router/http-req/build-test-body.js";
import type { InvocableFn, OneOrArray } from "@/utilities/_module-exports.js";

/** @internal */
type TestReqSettings = {
    method: HttpMethod;

    hostname?: string;

    url: string;

    params?: StringInputs;

    searchParams?: MultiStringInputs;

    headers?: StringInputs;

    cookies?: StringInputs;

    body?: TestReqBody;

    context?: IContext;
};

/**
 * Builds an {@link IHttpReq} from synthetic data, so tests don't need a real
 * Web API `Request`.
 *
 * Start with {@link TestHttpReqBuilder.create} for the URL, then chain
 * `set*`, `add*`, and `remove*` calls for the method, hostname, params,
 * search params, headers, cookies, body, and context. Every chained call
 * returns a new builder and leaves the original untouched; call
 * {@link TestHttpReqBuilder.build} to get the request.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Implementations
 */
export class TestHttpReqBuilder {
    /**
     * Creates a builder for the given URL. The method defaults to `GET`.
     */
    static create(url: string): TestHttpReqBuilder {
        return new TestHttpReqBuilder({
            url,
            method: "GET",
        });
    }

    readonly #settings: TestReqSettings;

    private constructor(settings: TestReqSettings) {
        this.#settings = settings;
    }

    /**
     * Sets the HTTP method.
     */
    setMethod(method: HttpMethod): TestHttpReqBuilder {
        return new TestHttpReqBuilder({
            ...this.#settings,
            method,
        });
    }

    /**
     * Sets the hostname; defaults to `https://test.local`.
     */
    setHostname(hostname: string): TestHttpReqBuilder {
        return new TestHttpReqBuilder({
            ...this.#settings,
            hostname,
        });
    }

    /**
     * Replaces all path parameters.
     */
    setParams(params: StringInputs): TestHttpReqBuilder {
        return new TestHttpReqBuilder({
            ...this.#settings,
            params,
        });
    }

    /**
     * Merges the given path parameters into the existing ones.
     */
    addParams(params: StringInputs): TestHttpReqBuilder {
        return new TestHttpReqBuilder({
            ...this.#settings,
            params: {
                ...this.#settings.params,
                ...params,
            },
        });
    }

    /**
     * Adds a single path parameter.
     */
    addParam(name: string, value: string): TestHttpReqBuilder {
        return this.addParams({
            [name]: value,
        });
    }

    /**
     * Removes the given path parameters.
     */
    removeParams(...names: Array<string>): TestHttpReqBuilder {
        const params = Object.fromEntries(
            Object.entries(this.#settings.params ?? {}).filter(
                ([key]) => !names.includes(key),
            ),
        );
        return new TestHttpReqBuilder({
            ...this.#settings,
            params,
        });
    }

    /**
     * Replaces all search parameters.
     */
    setSearchParams(searchParams: MultiStringInputs): TestHttpReqBuilder {
        return new TestHttpReqBuilder({
            ...this.#settings,
            searchParams,
        });
    }

    /**
     * Merges the given search parameters into the existing ones.
     */
    addSearchParams(searchParams: MultiStringInputs): TestHttpReqBuilder {
        return new TestHttpReqBuilder({
            ...this.#settings,
            searchParams: {
                ...this.#settings.searchParams,
                ...searchParams,
            },
        });
    }

    /**
     * Adds a single search parameter.
     */
    addSearchParam(
        name: string,
        value: OneOrArray<string>,
    ): TestHttpReqBuilder {
        return this.addSearchParams({
            [name]: value,
        });
    }

    /**
     * Removes the given search parameters.
     */
    removeSearchParams(...names: Array<string>): TestHttpReqBuilder {
        const searchParams = Object.fromEntries(
            Object.entries(this.#settings.searchParams ?? {}).filter(
                ([key]) => !names.includes(key),
            ),
        );
        return new TestHttpReqBuilder({
            ...this.#settings,
            searchParams,
        });
    }

    /**
     * Replaces all request headers.
     */
    setHeaders(headers?: StringInputs): TestHttpReqBuilder {
        return new TestHttpReqBuilder({
            ...this.#settings,
            headers,
        });
    }

    /**
     * Merges the given headers into the existing ones.
     */
    addHeaders(headers?: StringInputs): TestHttpReqBuilder {
        return new TestHttpReqBuilder({
            ...this.#settings,
            headers: {
                ...this.#settings.headers,
                ...headers,
            },
        });
    }

    /**
     * Adds a single request header.
     */
    addHeader(name: string, value: string): TestHttpReqBuilder {
        return this.addHeaders({
            [name]: value,
        });
    }

    /**
     * Removes the given request headers.
     */
    removeHeaders(...names: Array<string>): TestHttpReqBuilder {
        const headers = Object.fromEntries(
            Object.entries(this.#settings.headers ?? {}).filter(
                ([key]) => !names.includes(key),
            ),
        );
        return new TestHttpReqBuilder({
            ...this.#settings,
            headers,
        });
    }

    /**
     * Replaces all request cookies.
     */
    setCookies(cookies?: StringInputs): TestHttpReqBuilder {
        return new TestHttpReqBuilder({
            ...this.#settings,
            cookies,
        });
    }

    /**
     * Merges the given cookies into the existing ones.
     */
    addCookies(cookies?: StringInputs): TestHttpReqBuilder {
        return new TestHttpReqBuilder({
            ...this.#settings,
            cookies: {
                ...this.#settings.cookies,
                ...cookies,
            },
        });
    }

    /**
     * Adds a single request cookie.
     */
    addCookie(name: string, value: string): TestHttpReqBuilder {
        return this.addCookies({
            [name]: value,
        });
    }

    /**
     * Removes the given request cookies.
     */
    removeCookies(...names: Array<string>): TestHttpReqBuilder {
        const cookies = Object.fromEntries(
            Object.entries(this.#settings.cookies ?? {}).filter(
                ([key]) => !names.includes(key),
            ),
        );
        return new TestHttpReqBuilder({
            ...this.#settings,
            cookies,
        });
    }

    /**
     * Sets a JSON body.
     */
    setJson<TJsonData = unknown>(data: TJsonData): TestHttpReqBuilder {
        return new TestHttpReqBuilder({
            ...this.#settings,
            body: {
                type: "application/json",
                data,
            },
        });
    }

    /**
     * Sets a URL-encoded form body.
     */
    setFormUrlEncoded<TFormUrlEncodedData extends StringInputs = StringInputs>(
        data: TFormUrlEncodedData,
    ): TestHttpReqBuilder {
        return new TestHttpReqBuilder({
            ...this.#settings,
            body: {
                type: "application/x-www-form-urlencoded",
                data,
            },
        });
    }

    /**
     * Sets a multipart form data body.
     */
    setFormData<
        TFormUrlEncodedData extends TestReqMultipartFormDataBody["data"] =
            TestReqMultipartFormDataBody["data"],
    >(data: TFormUrlEncodedData): TestHttpReqBuilder {
        return new TestHttpReqBuilder({
            ...this.#settings,
            body: {
                type: "multipart/form-data",
                data,
            },
        });
    }

    /**
     * Sets a custom, untyped body.
     */
    setBody(data: unknown): TestHttpReqBuilder {
        return new TestHttpReqBuilder({
            ...this.#settings,
            body: {
                type: "custom",
                data,
            },
        });
    }

    /**
     * Applies `updateFn` to a copy of the current context and stores the
     * returned context. The original context is never mutated.
     */
    updateContext(
        updateFn: InvocableFn<[context: IContext], IContext>,
    ): TestHttpReqBuilder {
        const context = this.#settings.context ?? new Context(new Map());
        return new TestHttpReqBuilder({
            ...this.#settings,
            context: updateFn(Context.copy(context)),
        });
    }

    /**
     * Builds the `IHttpReq` from the configured settings.
     */
    build(): IHttpReq {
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
        } = this.#settings;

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
}
