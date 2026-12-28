import type {
    CookieSetSettings,
    IHttpReq,
    IHttpRes,
} from "@/http-router/contracts/_module-exports.js";
import type { ISessionIdAccessor } from "@/session/contracts/_module-exports.js";

/**
 * Settings for {@link CookieSessionIdAccessor}.
 */
export type CookieSessionIdAccessorSettings = {
    /**
     * Name of the cookie holding the session id.
     *
     * @default "sessionId"
     */
    cookieName?: string;

    /**
     * Attributes applied when writing the session id cookie.
     *
     * @default {}
     */
    cookieSettings?: CookieSetSettings;
};

/**
 * Session id accessor backed by a request cookie and response `Set-Cookie`
 * header.
 */
export class CookieSessionIdAccessor implements ISessionIdAccessor {
    readonly #cookieName: string;
    readonly #cookieSettings: CookieSetSettings;

    constructor(settings: CookieSessionIdAccessorSettings = {}) {
        const { cookieName = "sessionId", cookieSettings = {} } = settings;
        this.#cookieName = cookieName;
        this.#cookieSettings = cookieSettings;
    }

    /**
     * Returns the session id cookie value from `req`.
     */
    get(req: IHttpReq): string | null {
        return req.cookies()[this.#cookieName] ?? null;
    }

    /**
     * Sets the session id cookie on `res` and returns the response.
     */
    set(res: IHttpRes, sessionId: string): IHttpRes {
        return res.putCookie(this.#cookieName, sessionId, this.#cookieSettings);
    }
}
