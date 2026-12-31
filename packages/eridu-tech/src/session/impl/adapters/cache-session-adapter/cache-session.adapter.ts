import type { ICacheAdapter } from "@/cache/contracts/_module-exports.js";
import type { ISessionAdapter, SessionData } from "@/session/contracts/_module-exports.js";
import type { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

/**
 * Configuration for the {@link CacheSessionAdapter} class.
 */
export type CacheSessionAdapterSettings = {
    /**
     * The cache adapter that stores session data.
     */
    adapter: ICacheAdapter<SessionData | string>;
};

/**
 * Session adapter backed by an {@link ICacheAdapter}.
 *
 * Session ids are used as cache keys and session expirations are converted
 * to absolute cache expiration dates.
 */
export class CacheSessionAdapter implements ISessionAdapter {
    readonly #adapter: ICacheAdapter<SessionData | string>;

    constructor(settings: CacheSessionAdapterSettings) {
        this.#adapter = settings.adapter;
    }

    get(id: string): Promise<SessionData | string | null> {
        return this.#adapter.get(id);
    }

    put(id: string, data: SessionData | string, expiration: TimeSpan): Promise<void> {
        return this.#adapter.put(id, data, expiration.toEndDate());
    }

    remove(id: string): Promise<void> {
        return this.#adapter.removeMany([id]);
    }
}
