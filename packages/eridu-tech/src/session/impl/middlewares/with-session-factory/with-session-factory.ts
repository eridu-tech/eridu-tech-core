import { v4 } from "uuid";

import { CurrentSession } from "@/session/impl/core/current-session/_module.js";
import { currentSessionToData } from "@/session/impl/middlewares/with-session-factory/current-session-to-data.js";
import { sessionDataToMap } from "@/session/impl/middlewares/with-session-factory/session-data-to-map.js";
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
 * Settings for the {@link withSessionFactory} middleware.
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
     * Reads the session id from requests and writes it to responses when it is
     * created or changed.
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
 * Creates HTTP middleware that runs `next` with a {@link CurrentSession}.
 *
 * It loads the session id from `sessionIdAccessor`, generates one when missing,
 * loads data with `session.getOr`, and exposes the session through
 * `currentSessionToken`.
 *
 * The session is persisted only after `next` resolves. The id is written with
 * `sessionIdAccessor.set` only when it is new or changed by `regenerate()` or
 * `invalidate()`. If `next` throws, neither happens.
 *
 * `regenerate()` and `invalidate()` remove the old session immediately. If
 * `next` later throws, the old session stays removed and the new one is not
 * persisted or returned. This keeps revoked sessions revoked and prevents
 * failed requests from committing new state.
 *
 * Concurrent requests sharing a session id use last write wins semantics.
 *
 * @param settings - The middleware settings.
 * @returns HTTP middleware that runs a request with the current session active.
 */
export function withSessionFactory(settings: WithSessionSettings): HttpMiddlewareFn {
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
