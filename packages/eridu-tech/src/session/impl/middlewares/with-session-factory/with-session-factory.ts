import { v4 } from "uuid";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { CurrentSession } from "@/session/impl/core/current-session/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { callInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { ContextToken } from "@/execution-context/contracts/_module-exports.js";
import type { HttpMiddlewareFn } from "@/http-router/contracts/_module-exports.js";
import type {
    ICurrentSession,
    ISessionIdAccessor,
    ISessionResolver,
    SessionData,
} from "@/session/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/time-span.contract.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Settings for {@link withSessionFactory}.
 *
 * @typeParam TAdapters - Union of the registered adapter names.
 */
export type WithSessionFactorySettings<TAdapters extends string = string> = {
    /**
     * The session resolver used to load and persist sessions.
     */
    session: ISessionResolver<TAdapters>;
};

/**
 * Settings for the `withSession` middleware returned by
 * {@link withSessionFactory}.
 */
export type WithSessionSettings = {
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
 * Creates `withSession` HTTP middleware bound to a session resolver and
 * execution context.
 */
export type WithSession = (settings: WithSessionSettings) => HttpMiddlewareFn;

/**
 * Resolver-facing API returned by {@link withSessionFactory}.
 *
 * Calling `use()` returns a {@link WithSession} bound to the selected adapter.
 *
 * @typeParam TAdapters - Union of the registered adapter names.
 */
export type WithSessionResolver<TAdapters extends string = string> = {
    /**
     * Selects the adapter the returned middleware factory uses.
     *
     * @param adapterName - The adapter to use. Defaults to the resolver's
     * default adapter.
     * @returns A {@link WithSession} bound to the selected adapter.
     */
    use(adapterName?: TAdapters): WithSession;
};

/**
 * Result returned by {@link withSessionFactory}.
 *
 * @typeParam TAdapters - Union of the registered adapter names.
 */
export type WithSessionFactoryResult<TAdapters extends string = string> = {
    /**
     * The `withSession` middleware factory with `use()` support.
     */
    middleware: WithSession & WithSessionResolver<TAdapters>;

    /**
     * The context token used to expose the current session on `req.context`.
     */
    sessionToken: ContextToken<ICurrentSession>;
};

/**
 * Creates a {@link WithSession} factory bound to `session`.
 *
 * The middleware exposes the active session during the request and persists
 * changes only after `next` resolves. The session id is sent to the client only
 * when it is created or replaced.
 *
 * Replacing a session id removes the old session immediately. If `next` later
 * throws, the old session stays removed and the new session is not persisted or
 * returned. Concurrent requests sharing a session id use last write wins
 * semantics.
 *
 * Calling the returned factory uses the resolver's default adapter while
 * `use()` selects a specific one.
 *
 * @param settings - The shared session resolver.
 * @returns The `withSession` middleware factory and the context token used to expose the current session.
 */
export function withSessionFactory<TAdapters extends string = string>(
    settings: WithSessionFactorySettings<TAdapters>,
): WithSessionFactoryResult<TAdapters> {
    const { session: sessionResolver } = settings;
    const sessionToken = contextToken<ICurrentSession>("SESSION");

    const withSessionResolver: WithSessionResolver<TAdapters>["use"] = (adapterName) => {
        return ({
            sessionIdAccessor,
            createSessionId = () => v4(),
            ttl = TimeSpan.fromMinutes(120),
        }) => {
            return async ({ req, next }) => {
                const session = sessionResolver.use(adapterName);
                let storedData: SessionData | null = null;
                let sessionId: string;

                const initialSessionId = sessionIdAccessor.get(req);
                if (initialSessionId === null) {
                    sessionId = callInvocable(createSessionId);
                } else {
                    storedData = await session.get(initialSessionId);
                    if (storedData === null) {
                        sessionId = callInvocable(createSessionId);
                    } else {
                        sessionId = initialSessionId;
                    }
                }

                const currentSession = new CurrentSession({
                    id: sessionId,
                    map: new Map(Object.entries(storedData ?? {})),
                    session,
                    createSessionId,
                });

                req.context.put(sessionToken, currentSession);
                const response = await next();

                const isNewSession = storedData === null;
                const hasSessionIdChanged = initialSessionId !== currentSession.id;
                let updatedResponse = response;
                if (isNewSession || hasSessionIdChanged) {
                    updatedResponse = sessionIdAccessor.set(response, currentSession.id);
                }

                await session.put(currentSession.id, Object.fromEntries(currentSession), ttl);
                return updatedResponse;
            };
        };
    };

    const middleware = withSessionResolver() as WithSession & WithSessionResolver<TAdapters>;
    middleware.use = withSessionResolver;
    return { middleware, sessionToken };
}
