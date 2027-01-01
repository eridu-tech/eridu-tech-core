import { CacheSessionAdapter } from "@/session/impl/adapters/cache-session-adapter/_module-exports.js";
import { isSessionAdapter } from "@/session/impl/core/session-resolver-provider/is-session-adapter.js";

import type { ICacheAdapter } from "@/cache/contracts/_module-exports.js";
import type { ISessionAdapter, SessionData } from "@/session/contracts/_module-exports.js";
import type { SessionAdapters } from "@/session/impl/core/session-resolver/_module.js";

/**
 * @internal
 */
export function toSessionAdapters<TAdapters extends string>(
    adapters: Partial<Record<TAdapters, ICacheAdapter | ISessionAdapter>>,
): SessionAdapters<TAdapters> {
    const sessionAdapters = {} as SessionAdapters<TAdapters>;
    for (const adapterName of Object.keys(adapters) as Array<TAdapters>) {
        const adapter = adapters[adapterName];
        if (adapter === undefined) {
            continue;
        }
        if (isSessionAdapter(adapter)) {
            sessionAdapters[adapterName] = adapter;
        } else {
            sessionAdapters[adapterName] = new CacheSessionAdapter({
                adapter: adapter as ICacheAdapter<SessionData | string>,
            });
        }
    }
    return sessionAdapters;
}
