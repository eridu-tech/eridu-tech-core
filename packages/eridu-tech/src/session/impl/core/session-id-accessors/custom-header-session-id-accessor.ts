import type { IHttpReq, IHttpRes } from "@/http-router/contracts/_module-exports.js";
import type { ISessionIdAccessor } from "@/session/contracts/_module-exports.js";

/**
 * Settings for {@link CustomHeaderSessionIdAccessor}.
 */
export type CustomHeaderSessionIdAccessorSettings = {
    /**
     * Name of the header holding the session id.
     */
    headerName: string;
};

/**
 * Session id accessor backed by a custom request and response header.
 */
export class CustomHeaderSessionIdAccessor implements ISessionIdAccessor {
    readonly #headerName: string;

    constructor(settings: CustomHeaderSessionIdAccessorSettings) {
        this.#headerName = settings.headerName;
    }

    /**
     * Returns the session id header value from `req`.
     */
    get(req: IHttpReq): string | null {
        return req.headers()[this.#headerName.toLowerCase()] ?? null;
    }

    /**
     * Sets the session id header on `res` and returns the response.
     */
    set(res: IHttpRes, sessionId: string): IHttpRes {
        return res.setHeader(this.#headerName, sessionId);
    }
}
