import type { IHttpReq, IHttpRes } from "@/http-router/contracts/_module-exports.js";
import type { ISessionIdAccessor } from "@/session/contracts/_module-exports.js";

/**
 * Session id accessor backed by the `Authorization` header using the bearer
 * token scheme.
 */
export class BearerTokenSessionIdAccessor implements ISessionIdAccessor {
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
     * Sets the bearer token `Authorization` header on `res` and returns the
     * response.
     */
    set(res: IHttpRes, sessionId: string): IHttpRes {
        return res.setHeader("Authorization", `Bearer ${sessionId}`);
    }
}
