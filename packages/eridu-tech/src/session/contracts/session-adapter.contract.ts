import type { SessionData } from "@/session/contracts/session.contract.js";
import type { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

/**
 * Low level session storage contract for persisting session data by id.
 */
export type ISessionAdapter = {
    /**
     * Gets the stored data for `id`, or `null` when the session is missing.
     */
    get(id: string): Promise<SessionData | string | null>;

    /**
     * Stores `data` for `id`, creating the session when missing and replacing it
     * when present. Data can be a {@link SessionData} object or a raw string
     * payload.
     *
     * @param expiration - Time to live for the stored session.
     */
    put(id: string, data: SessionData | string, expiration: TimeSpan): Promise<void>;

    /**
     * Removes the session with `id`. Missing sessions are ignored.
     */
    remove(id: string): Promise<void>;
};
