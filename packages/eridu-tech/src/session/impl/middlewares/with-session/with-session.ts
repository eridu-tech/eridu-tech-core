import { v4 } from "uuid";

import { CurrentSession } from "@/session/impl/core/current-session/_module.js";
import { currentSessionToData } from "@/session/impl/core/session-id-accessors/current-session-to-data.js";
import { sessionDataToMap } from "@/session/impl/middlewares/with-session/session-data-to-map.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { callInvocable } from "@/utilities/impl/core/_module-exports.js";

import type {
    ContextToken,
    IExecutionContext,
} from "@/execution-context/contracts/_module-exports.js";
import type { HttpHandlerArgs, HttpMiddlewareFn } from "@/http-router/contracts/_module-exports.js";
import type {
    ICurrentSession,
    ISession,
    ISessionIdAccessor,
} from "@/session/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/time-span.contract.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Retrieves the existing session id from HTTP handler arguments.
 */
export type getSessionId = Invocable<[args: HttpHandlerArgs], Promisable<string | null>>;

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
     * Reads the session id from the incoming request and writes the session id
     * to the outgoing response.
     */
    sessionIdAccessor: ISessionIdAccessor;

    /**
     * Creates a session id when `sessionIdAccessor.get` returns `null`.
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
 * Creates HTTP middleware that binds a {@link CurrentSession} to the execution
 * context for each request.
 *
 * Resolves the session id through `sessionIdAccessor.get`, loads the stored
 * session data, exposes the current session through `currentSessionToken`, and
 * runs the downstream handler. The response returned by the handler is passed
 * through `sessionIdAccessor.set` before being returned. The current session
 * values are persisted under the final session id whether the handler resolves
 * or throws, so changes made by `regenerate()` and `invalidate()` are
 * respected.
 *
 * @param settings - The middleware settings.
 * @returns HTTP middleware that runs the request with the current session active.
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
            const sessionId = sessionIdAccessor.get(req) ?? callInvocable(createSessionId);
            const storedData = await session.getOr(sessionId, {});
            const currentSession = new CurrentSession({
                id: sessionId,
                map: sessionDataToMap(storedData),
                session,
            });
            executionContext.put(currentSessionToken, currentSession);
            const res = sessionIdAccessor.set(await next(), sessionId);
            await session.put(currentSession.id, currentSessionToData(currentSession), ttl);
            return res;
        });
    };
}
