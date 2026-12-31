// oxlint-disable-next-line no-unused-vars
import { SessionNotFoundError } from "@/session/contracts/session.errors.js";

import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { AsyncLazyable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Stored values for one session, keyed by session token key.
 */
export type SessionData = Record<string, unknown>;

/**
 * Read only session storage contract for loading persisted sessions by id.
 */
export type IReadableSession = {
    /**
     * Gets the stored data for `id`, or `null` when the session is missing.
     */
    get(id: string): Promise<SessionData | null>;

    /**
     * Gets the stored data for `id`, or resolves `defaultValue` when the session
     * is missing.
     */
    getOr(id: string, defaultValue: AsyncLazyable<SessionData>): Promise<SessionData>;

    /**
     * Gets the stored data for `id`, throwing when the session is missing.
     *
     * @throws {SessionNotFoundError} When the session is missing.
     */
    getOrFail(id: string): Promise<SessionData>;

    /**
     * Returns `true` when a session with `id` exists.
     */
    exists(id: string): Promise<boolean>;

    /**
     * Returns `true` when no session with `id` exists.
     */
    missing(id: string): Promise<boolean>;
};

/**
 * Write only session storage contract for persisting and removing sessions by id.
 */
export type IWritableSession = {
    /**
     * Stores `data` for `id`, creating the session when missing and replacing it
     * when present.
     *
     * @param expiration - Time to live for the stored session.
     */
    put(id: string, data: SessionData, expiration: ITimeSpan): Promise<void>;

    /**
     * Removes the session with `id`. Missing sessions are ignored.
     */
    remove(id: string): Promise<void>;
};

/**
 * Full session contract combining {@link IWritableSession} and
 * {@link IReadableSession}.
 */
export type ISession = IWritableSession & IReadableSession;
