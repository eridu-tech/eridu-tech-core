import type { IHttpReq, IHttpRes } from "@/http-router/contracts/_module-exports.js";
import type { ISessionIdAccessor } from "@/session/contracts/_module-exports.js";

/**
 * Settings for {@link BearerTokenSessionIdAccessor}.
 */
export type BearerTokenSessionIdAccessorSettings = {
    /**
     * Writes the session id to the response `Authorization` header when
     * enabled. Disabled by default to avoid exposing session tokens in
     * responses.
     *
     * @default false
     */
    writeToResponse?: boolean;
};

/**
 * Session id accessor backed by the `Authorization` header using the bearer
 * token scheme.
 */
export class BearerTokenSessionIdAccessor implements ISessionIdAccessor {
    readonly #writeToResponse: boolean;

    constructor(settings: BearerTokenSessionIdAccessorSettings = {}) {
        this.#writeToResponse = settings.writeToResponse ?? false;
    }

    /**
     * Returns the bearer token from the `Authorization` header, or `null` when
     * it is missing or not a bearer token.
     */
    get(req: IHttpReq): string | null {
        const authorization = req.headers()["authorization"];
        if (authorization === undefined) {
            return null;
        }
        const match = /^bearer\s+(\S+)$/i.exec(authorization.trim());
        return match?.[1] ?? null;
    }

    /**
     * Returns `res` unchanged unless `writeToResponse` is enabled, in which
     * case the bearer token `Authorization` header is set.
     */
    set(res: IHttpRes, sessionId: string): IHttpRes {
        if (!this.#writeToResponse) {
            return res;
        }
        return res.setHeader("Authorization", `Bearer ${sessionId}`);
    }
}
