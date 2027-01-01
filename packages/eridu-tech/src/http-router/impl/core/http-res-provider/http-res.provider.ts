import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { ProxyHttpRes } from "@/http-router/impl/core/proxy-http-res/_module.js";

import type { DiToken, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { IHttpRes, IHttpRouter } from "@/http-router/contracts/_module-exports.js";

/**
 * Settings for {@link httpResProvider}.
 *
 * `executionContext` stores the current response, and `httpRouter` receives the
 * response-binding middleware. Both are DI tokens.
 */
export type HttpResProviderSettings = {
    /**
     * DI token that resolves the execution context that stores the active response.
     */
    executionContext: DiToken<IExecutionContext>;

    /**
     * DI token that resolves the HTTP router that receives the response binding middleware.
     */
    httpRouter: DiToken<IHttpRouter>;
};

/**
 * Tokens exposed by {@link httpResProvider}.
 */
export type HttpResExports = {
    /**
     * Response proxy that reads the response returned by the route chain from
     * the execution context on each access.
     *
     * The response is stored after the next handler resolves. Accessing the
     * proxy while no response is active throws a `NotFoundExecutionContextError`.
     */
    httpRes: IHttpRes;
};

/**
 * Creates a provider factory that registers a response-bound `ProxyHttpRes`.
 *
 * On container init, adds middleware to `httpRouter` that stores the response
 * returned by the next handler in `executionContext`. The `httpRes` token reads
 * that response on each access.
 *
 * @param settings - Provider settings.
 * @returns A provider factory exposing the `httpRes` token.
 */
export function httpResProvider(
    settings: HttpResProviderSettings,
): ProviderFactory<HttpResExports> {
    const { executionContext, httpRouter } = settings;
    const httpRes = contextToken<IHttpRes>("CURRENT_HTTP_RES");
    return (container) => {
        container.onAfterInit({ httpRouter, executionContext }, (deps) => {
            deps.httpRouter.use(({ next }) => {
                return deps.executionContext.run(async () => {
                    const response = await next();
                    deps.executionContext.put(httpRes, response);
                    return response;
                });
            });
        });
        return {
            httpRes: container.registerFactory({
                label: ProxyHttpRes.name,
                deps: {
                    executionContext,
                },
                factory: (deps) => {
                    return new ProxyHttpRes({
                        get: () => {
                            return deps.executionContext.getOrFail(httpRes);
                        },
                    });
                },
            }),
        };
    };
}
