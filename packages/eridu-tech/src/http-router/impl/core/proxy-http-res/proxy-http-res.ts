import type { IFileSize } from "@/file-size/contracts/_module-exports.js";
import type {
    CookieScope,
    CookieSetSettings,
    HttpResCacheControl,
    HttpResContentDisposition,
    HttpResContentEncoding,
    HttpResContentLanguage,
    HttpResContentRange,
    HttpResContentType,
    HttpResETag,
    IHttpRes,
    HttpStatus,
} from "@/http-router/contracts/_module-exports.js";
import type { ProxyResolverSettings } from "@/utilities/contracts/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyHttpRes}.
 *
 * `get` is invoked to obtain the underlying response on every operation.
 */
export type ProxyHttpResSettings = ProxyResolverSettings<IHttpRes>;

/**
 * An {@link IHttpRes} that delegates to the response returned by `get`.
 *
 * This class can be used as a container proxy or response-scoped proxy.
 *
 * Setter methods delegate to the response resolved at the time of the call and
 * return this proxy. A `setHeader`, `putCookie`, or similar chain keeps
 * resolving through `get`, while reads and `buildWebRes` use the response
 * resolved at the time of the call.
 */
export class ProxyHttpRes implements IHttpRes {
    readonly #settings: ProxyHttpResSettings;

    constructor(settings: ProxyHttpResSettings) {
        this.#settings = settings;
    }

    #resolve(): IHttpRes {
        return this.#settings.get();
    }

    setContentType(type: HttpResContentType): IHttpRes {
        this.#resolve().setContentType(type);
        return this;
    }

    setContentLength(length: number | IFileSize): IHttpRes {
        this.#resolve().setContentLength(length);
        return this;
    }

    setContentEncoding(encoding: HttpResContentEncoding): IHttpRes {
        this.#resolve().setContentEncoding(encoding);
        return this;
    }

    setContentLanguage(language: HttpResContentLanguage): IHttpRes {
        this.#resolve().setContentLanguage(language);
        return this;
    }

    setContentDisposition(disposition: HttpResContentDisposition): IHttpRes {
        this.#resolve().setContentDisposition(disposition);
        return this;
    }

    setContentRange(range: HttpResContentRange): IHttpRes {
        this.#resolve().setContentRange(range);
        return this;
    }

    setCacheControl(cacheControl: HttpResCacheControl): IHttpRes {
        this.#resolve().setCacheControl(cacheControl);
        return this;
    }

    setETag(eTag: HttpResETag): IHttpRes {
        this.#resolve().setETag(eTag);
        return this;
    }

    setLocation(location: string): IHttpRes {
        this.#resolve().setLocation(location);
        return this;
    }

    setHeader(key: string, value: string): IHttpRes {
        this.#resolve().setHeader(key, value);
        return this;
    }

    appendHeader(key: string, value: string): IHttpRes {
        this.#resolve().appendHeader(key, value);
        return this;
    }

    getHeader(key: string): string | null {
        return this.#resolve().getHeader(key);
    }

    setStatus(status: HttpStatus | number): IHttpRes {
        this.#resolve().setStatus(status);
        return this;
    }

    setStatusText(statusText: string): IHttpRes {
        this.#resolve().setStatusText(statusText);
        return this;
    }

    setBody(content: string | ArrayBuffer | Uint8Array | AsyncIterable<unknown>): IHttpRes {
        this.#resolve().setBody(content);
        return this;
    }

    putCookie(name: string, value: string, settings?: CookieSetSettings): IHttpRes {
        this.#resolve().putCookie(name, value, settings);
        return this;
    }

    removeCookie(name: string, settings?: CookieScope): IHttpRes {
        this.#resolve().removeCookie(name, settings);
        return this;
    }

    withoutCookies(name?: string): IHttpRes {
        this.#resolve().withoutCookies(name);
        return this;
    }

    hasCookies(name?: string): boolean {
        return this.#resolve().hasCookies(name);
    }

    buildWebRes(): Response {
        return this.#resolve().buildWebRes();
    }
}
