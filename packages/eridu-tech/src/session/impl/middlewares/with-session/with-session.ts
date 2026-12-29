import { v4 } from "uuid";

import { CurrentSession } from "@/session/impl/core/current-session/_module.js";
import { currentSessionToData } from "@/session/impl/middlewares/with-session/current-session-to-data.js";
import { sessionDataToMap } from "@/session/impl/middlewares/with-session/session-data-to-map.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { callInvocable } from "@/utilities/impl/core/_module-exports.js";

import type {
    ContextToken,
    IExecutionContext,
} from "@/execution-context/contracts/_module-exports.js";
import type { HttpMiddlewareFn } from "@/http-router/contracts/_module-exports.js";
import type {
    ICurrentSession,
    ISession,
    ISessionIdAccessor,
} from "@/session/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/time-span.contract.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Settings for the {@link withSession} middleware.
 */
export type WithSessionSettings = {
    /**
     * The session store used to load and persist sessions.
     */
    session: Pick<ISession, "remove" | "put" | "getOr">;

    /**
     * The execution context that holds the current session.
     */
    executionContext: IExecutionContext;

    /**
     * The context token used to expose the current session.
     */
    currentSessionToken: ContextToken<ICurrentSession>;

    /**
     * Reads the session id from the incoming request and writes newly created
     * or changed session ids to the outgoing response.
     */
    sessionIdAccessor: ISessionIdAccessor;

    /**
     * Creates session ids for new sessions and for session rotation.
     *
     * @default
     * ```ts
     * import { v4 } from "uuid";
     *
     * () => v4()
     * ```
     */
    createSessionId?: Invocable<[], string>;

    /**
     * Time to live applied when persisting the session.
     *
     * @default
     * ```ts
     * import { TimeSpan } from "eridu-tech/time-span";
     *
     * TimeSpan.fromMinutes(120)
     * ```
     */
    ttl?: ITimeSpan;
};

/**
 * Creates HTTP middleware that exposes a {@link CurrentSession} for each
 * request through `currentSessionToken`.
 *
 * The middleware resolves the session id, loads its data, runs `next`, and
 * persists the session data. It writes the final id to the response through
 * `sessionIdAccessor.set` only when the request had no session id initially
 * or the initial id was replaced by `regenerate()` or `invalidate()`.
 *
 * If `next` throws, the session is not persisted. Requests sharing a session id
 * use last write wins semantics.
 *
 * @param settings - The middleware settings.
 * @returns HTTP middleware that runs a request with the current session active.
 */
export function withSession(settings: WithSessionSettings): HttpMiddlewareFn {
    const {
        session,
        executionContext,
        currentSessionToken,
        sessionIdAccessor,
        createSessionId = () => v4(),
        ttl = TimeSpan.fromMinutes(120),
    } = settings;

    return ({ req, next }) => {
        return executionContext.run(async () => {
            const initialSessionId = sessionIdAccessor.get(req);
            const sessionId = initialSessionId ?? callInvocable(createSessionId);
            const storedData = await session.getOr(sessionId, {});
            const currentSession = new CurrentSession({
                id: sessionId,
                map: sessionDataToMap(storedData),
                session,
                createSessionId,
            });
            executionContext.put(currentSessionToken, currentSession);
            const response = await next();
            const isNewSession = initialSessionId === null;
            const hasSessionIdChanged = initialSessionId !== currentSession.id;
            let updatedResponse = response;
            if (isNewSession || hasSessionIdChanged) {
                updatedResponse = sessionIdAccessor.set(response, currentSession.id);
            }
            await session.put(currentSession.id, currentSessionToData(currentSession), ttl);
            return updatedResponse;
        });
    };
}
