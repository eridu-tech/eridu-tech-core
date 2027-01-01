import { ProxyCurrentSession } from "@/session/impl/core/proxy-current-session/_module.js";

import type { DiToken, EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { ContextToken } from "@/execution-context/contracts/_module-exports.js";
import type { IHttpReq } from "@/http-router/contracts/_module-exports.js";
import type { ICurrentSession } from "@/session/contracts/_module-exports.js";

/**
 * Settings for {@link currentSessionProvider}.
 *
 * `httpReq` is a DI token. `currentSessionToken` must be the same context token
 * the session middleware uses to expose the current session on `req.context`.
 */
export type CurrentSessionProviderSettings = EnhancerSetting<ICurrentSession> & {
    /**
     * DI token that resolves the request proxy used to read the active request context.
     */
    httpReq: DiToken<IHttpReq>;

    /**
     * The context token the session middleware uses to expose the current session
     * on `req.context`.
     */
    currentSessionToken: ContextToken<ICurrentSession>;
};

/**
 * Tokens exposed by {@link currentSessionProvider}.
 */
export type CurrentSessionExports = {
    /**
     * The current session proxy registered by {@link currentSessionProvider}.
     */
    currentSession: ICurrentSession;
};

/**
 * Creates a provider factory that registers a {@link ProxyCurrentSession} bound
 * to the active request context.
 *
 * The proxy reads the current session from `httpReq.context` on every access, so
 * the session middleware must have run for the route before the session is used.
 *
 * Accessing the current session outside an active request throws a
 * `NotFoundExecutionContextError`. Accessing it on a route where the session
 * middleware did not run also throws a `NotFoundExecutionContextError`.
 *
 * @param settings - Provider settings.
 * @returns A provider factory exposing the `currentSession` token.
 */
export function currentSessionProvider(
    settings: CurrentSessionProviderSettings,
): ProviderFactory<CurrentSessionExports> {
    const { httpReq, currentSessionToken, enhance } = settings;
    return (container) => {
        return {
            currentSession: container.registerFactory({
                label: ProxyCurrentSession.name,
                enhance,
                deps: {
                    httpReq,
                },
                factory: (deps): ICurrentSession => {
                    return new ProxyCurrentSession({
                        get: () => {
                            return deps.httpReq.context.getOrFail(currentSessionToken);
                        },
                    });
                },
            }),
        };
    };
}
