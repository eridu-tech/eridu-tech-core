import { TO_BYTES } from "@/file-size/contracts/_module-exports.js";
import { buildWebRes } from "@/http-router/impl/core/http-router/http-res/build-web-res.js";
import { hasCookies } from "@/http-router/impl/core/http-router/http-res/has-cookies.js";
import { putCookie } from "@/http-router/impl/core/http-router/http-res/put-cookie.js";
import { removeCookie } from "@/http-router/impl/core/http-router/http-res/remove-cookie.js";
import { withoutCookies } from "@/http-router/impl/core/http-router/http-res/without-cookies.js";
import { validateSync } from "@/utilities/impl/core/_module-exports.js";

import type { IFileSize } from "@/file-size/contracts/_module-exports.js";
import type {
    HttpResContentType,
    HttpResContentEncoding,
    HttpResContentLanguage,
    HttpResContentDisposition,
    HttpResContentRange,
    HttpResCacheControl,
    HttpResETag,
    IHttpRes,
    HttpStatus,
    CookieSetSettings,
    CookieScope,
} from "@/http-router/contracts/_module-exports.js";
import type { StandardSchemaV1 } from "@standard-schema/spec";

/**
 * Settings used to create an {@link HttpRes} instance directly.
 */
export type IHttpResSettings = {
    /**
     * Response headers. Defaults to an empty `Headers` instance.
     */
    headers?: Headers;

    /**
     * HTTP status code. Defaults to `null`, which lets the Web API `Response`
     * default to `200`.
     */
    status?: number;

    /**
     * HTTP status text. Defaults to `null`, which leaves the status text empty.
     */
    statusText?: string;

    /**
     * Response body source. Defaults to `null`, which builds a response without a body.
     */
    body?: ReadableStream | null;
};

/**
 * The default implementation of {@link IHttpRes}.
 *
 * Instances are mutable. Setter methods modify the response in place and
 * return the same instance for chaining.
 *
 * Use the static helpers ({@link HttpRes.create}, {@link HttpRes.json},
 * {@link HttpRes.text}, {@link HttpRes.html}, {@link HttpRes.notFound},
 * {@link HttpRes.redirect}, {@link HttpRes.permanentRedirect},
 * {@link HttpRes.fromWebRes}) to create a response; the constructor is
 * private.
 */
export class HttpRes implements IHttpRes {
    static create(): IHttpRes {
        return new HttpRes();
    }

    static fromWebRes(webRes: Response): IHttpRes {
        const res = HttpRes.create();
        for (const [key, value] of webRes.headers) {
            if (key.toLowerCase() === "set-cookie") {
                res.appendHeader(key, value);
                continue;
            }
            res.setHeader(key, value);
        }

        res.setStatus(webRes.status).setStatusText(webRes.statusText);

        if (webRes.body !== null) {
            res.setBody(webRes.body);
        }

        return res;
    }

    static text(content: string): IHttpRes {
        return HttpRes.create().setBody(content).setContentType("text/plain");
    }

    static html(content: string): IHttpRes {
        return HttpRes.create().setBody(content).setContentType("text/html");
    }

    static json<TData>(content: TData, schema?: StandardSchemaV1<unknown, TData>): IHttpRes {
        const res = HttpRes.create();
        if (schema !== undefined) {
            content = validateSync(schema, content);
        }
        return res.setBody(JSON.stringify(content)).setContentType("application/json");
    }

    static notFound(): IHttpRes {
        return HttpRes.create().setBody("Not found").setContentType("text/html").setStatus(404);
    }

    static redirect(url: string): IHttpRes {
        return HttpRes.create().setStatus(302).setLocation(url).setContentType("text/plain");
    }

    static permanentRedirect(url: string): IHttpRes {
        return HttpRes.create().setStatus(301).setLocation(url).setContentType("text/plain");
    }

    #headers: Headers;
    #status: number | null;
    #statusText: string | null;
    #body: string | ArrayBuffer | Uint8Array | AsyncIterable<unknown> | null;

    private constructor(settings: IHttpResSettings = {}) {
        const { headers = new Headers(), status = null, statusText = null, body = null } = settings;

        this.#headers = headers;
        this.#status = status;
        this.#statusText = statusText;
        this.#body = body;
    }

    setContentType(type: HttpResContentType): IHttpRes {
        return this.setHeader("Content-Type", type);
    }

    setContentLength(length: number | IFileSize): IHttpRes {
        return this.setHeader(
            "Content-Length",
            String(typeof length === "number" ? length : length[TO_BYTES]()),
        );
    }

    setContentEncoding(encoding: HttpResContentEncoding): IHttpRes {
        return this.setHeader("Content-Encoding", encoding);
    }

    setContentLanguage(language: HttpResContentLanguage): IHttpRes {
        return this.setHeader("Content-Language", language);
    }

    setContentDisposition(disposition: HttpResContentDisposition): IHttpRes {
        return this.setHeader("Content-Disposition", disposition);
    }

    setContentRange(range: HttpResContentRange): IHttpRes {
        return this.setHeader("Content-Range", range);
    }

    setCacheControl(cacheControl: HttpResCacheControl): IHttpRes {
        return this.setHeader("Cache-Control", cacheControl);
    }

    setETag(eTag: HttpResETag): IHttpRes {
        return this.setHeader("ETag", eTag);
    }

    setLocation(location: string): IHttpRes {
        return this.setHeader("Location", location);
    }

    setHeader(key: string, value: string): IHttpRes {
        this.#headers.set(key, value);
        return this;
    }

    appendHeader(key: string, value: string): IHttpRes {
        this.#headers.append(key, value);
        return this;
    }

    getHeader(key: string): string | null {
        return this.#headers.get(key) ?? null;
    }

    setStatus(status: HttpStatus | number): IHttpRes {
        this.#status = Number(status);
        return this;
    }

    setStatusText(statusText: string): IHttpRes {
        this.#statusText = statusText;
        return this;
    }

    setBody(content: string | ArrayBuffer | Uint8Array | AsyncIterable<Uint8Array>): IHttpRes {
        this.#body = content;
        return this;
    }

    putCookie(name: string, value: string, settings: CookieSetSettings = {}): IHttpRes {
        putCookie(this.#headers, name, value, settings);
        return this;
    }

    removeCookie(name: string, settings?: CookieScope): IHttpRes {
        removeCookie(this.#headers, name, settings);
        return this;
    }

    withoutCookies(name?: string): IHttpRes {
        withoutCookies(this.#headers, name);
        return this;
    }

    hasCookies(name?: string): boolean {
        return hasCookies(this.#headers, name);
    }

    buildWebRes(): Response {
        return buildWebRes({
            body: this.#body,
            status: this.#status,
            statusText: this.#statusText,
            headers: this.#headers,
        });
    }
}
