import { SessionNotFoundError } from "@/session/contracts/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { resolveAsyncLazyable } from "@/utilities/impl/core/_module-exports.js";

import type {
    ISession,
    ISessionAdapter,
    SessionData,
} from "@/session/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/time-span.contract.js";
import type { AsyncLazyable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Configuration for the {@link Session} class.
 */
export type SessionSettings = {
    /**
     * The session adapter that handles persistence.
     */
    adapter: ISessionAdapter;
};

/**
 * Core implementation of the session module.
 */
export class Session implements ISession {
    readonly #adapter: ISessionAdapter;

    constructor(settings: SessionSettings) {
        this.#adapter = settings.adapter;
    }

    put(id: string, data: SessionData, expiration: ITimeSpan): Promise<void> {
        return this.#adapter.put(id, data, TimeSpan.fromTimeSpan(expiration));
    }

    remove(id: string): Promise<void> {
        return this.#adapter.remove(id);
    }

    get(id: string): Promise<SessionData | null> {
        return this.#adapter.get(id);
    }

    async getOr(id: string, defaultValue: AsyncLazyable<SessionData>): Promise<SessionData> {
        const data = await this.get(id);
        if (data !== null) {
            return data;
        }
        return resolveAsyncLazyable(defaultValue);
    }

    async getOrFail(id: string): Promise<SessionData> {
        const data = await this.get(id);
        if (data === null) {
            throw SessionNotFoundError.create(id);
        }
        return data;
    }

    async exists(id: string): Promise<boolean> {
        return (await this.get(id)) !== null;
    }

    async missing(id: string): Promise<boolean> {
        return !(await this.exists(id));
    }
}
