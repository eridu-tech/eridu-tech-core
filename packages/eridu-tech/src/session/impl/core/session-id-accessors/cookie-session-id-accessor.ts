import type {
    CookieSetSettings,
    IHttpReq,
    IHttpRes,
} from "@/http-router/contracts/_module-exports.js";
import type { ISessionIdAccessor } from "@/session/contracts/_module-exports.js";

/**
 * Settings for {@link CookieSessionIdAccessor}.
 */
export type CookieSessionIdAccessorSettings = CookieSetSettings & {
    /**
     * Name of the cookie holding the session id.
     *
     * @default "sessionId"
     */
    cookieName?: string;
};

/**
 * Session id accessor backed by a request cookie and response `Set-Cookie`
 * header.
 *
 * By default, cookies use `HttpOnly`, `Secure`, `SameSite=Lax`, and `Path=/`.
 * Cookie expiration is independent from the session store time to live. Set
 * `expires` or `maxAge` to keep them aligned.
 */
export class CookieSessionIdAccessor implements ISessionIdAccessor {
    readonly #cookieName: string;
    readonly #cookieSettings: CookieSetSettings;

    constructor(settings: CookieSessionIdAccessorSettings = {}) {
        const { cookieName = "sessionId", ...cookieSettings } = settings;
        this.#cookieName = cookieName;
        this.#cookieSettings = {
            httpOnly: true,
            secure: true,
            sameSite: "Lax",
            path: "/",
            ...cookieSettings,
        };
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
