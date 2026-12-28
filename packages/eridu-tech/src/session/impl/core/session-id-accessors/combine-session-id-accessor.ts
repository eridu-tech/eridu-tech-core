import type { IHttpReq, IHttpRes } from "@/http-router/contracts/_module-exports.js";
import type { ISessionIdAccessor } from "@/session/contracts/_module-exports.js";

/**
 * Settings for {@link CombineSessionIdAccessor}.
 */
export type CombineSessionIdAccessorSettings = {
    /**
     * Accessors used in order when reading and all applied when writing.
     */
    accessors: Array<ISessionIdAccessor>;
};

/**
 * Session id accessor that delegates to multiple accessors.
 *
 * `get` returns the first session id that is not `null` in accessor order.
 * `set` applies every accessor to the response in order.
 */
export class CombineSessionIdAccessor implements ISessionIdAccessor {
    readonly #accessors: Array<ISessionIdAccessor>;

    constructor(settings: CombineSessionIdAccessorSettings) {
        this.#accessors = [...settings.accessors];
    }

    /**
     * Returns the first session id found by the accessors in order.
     */
    get(req: IHttpReq): string | null {
        for (const accessor of this.#accessors) {
            const sessionId = accessor.get(req);
            if (sessionId !== null) {
                return sessionId;
            }
        }
        return null;
    }

    /**
     * Applies every accessor to `res` in order and returns the response.
     */
    set(res: IHttpRes, sessionId: string): IHttpRes {
        let currentRes = res;
        for (const accessor of this.#accessors) {
            currentRes = accessor.set(currentRes, sessionId);
        }
        return currentRes;
    }
}
