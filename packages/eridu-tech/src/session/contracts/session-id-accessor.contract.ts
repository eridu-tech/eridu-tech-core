import type { IHttpReq, IHttpRes } from "@/http-router/contracts/_module-exports.js";

/**
 * Reads and writes the session identifier on HTTP request and response objects.
 */
export type ISessionIdAccessor = {
    /**
     * Returns the session identifier carried by `req`, or `null` when missing.
     *
     * @param req - The HTTP request to read.
     * @returns The session identifier or `null` when the request carries none.
     */
    get(req: IHttpReq): string | null;

    /**
     * Returns `res` updated with the session identifier.
     *
     * @param res - The HTTP response to update.
     * @param sessionId - The session identifier to write.
     * @returns The updated HTTP response.
     */
    set(res: IHttpRes, sessionId: string): IHttpRes;
};
