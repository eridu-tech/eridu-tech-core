import { sessionTokenToString } from "@/session/impl/middlewares/with-session-factory/session-token-to-string.js";

import type { SessionData, SessionEntry } from "@/session/contracts/_module-exports.js";

/**
 * @internal
 */
export function currentSessionToData(currentSession: Iterable<SessionEntry>): SessionData {
    return Object.fromEntries(
        [...currentSession].map(([token, value]) => [sessionTokenToString(token), value]),
    );
}
