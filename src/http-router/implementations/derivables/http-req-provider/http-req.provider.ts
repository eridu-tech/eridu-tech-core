/**
 * @module HttpRouter
 */

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { ProxyHttpReq } from "@/http-router/implementations/derivables/proxy-http-req/_module.js";

import type {
    DiToken,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type {
    IHttpReq,
    IHttpRouter,
} from "@/http-router/contracts/_module-exports.js";

/**
 * Settings for {@link httpReqProvider}.
 *
 * `executionContext` stores the current request, and `httpRouter` receives the
 * request-binding middleware. Both are DI tokens.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Derivables
 */
export type HttpReqProviderSettings = {
    executionContext: DiToken<IExecutionContext>;
    httpRouter: DiToken<IHttpRouter>;
};

/**
 * Tokens exposed by {@link httpReqProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Derivables
 */
export type HttpReqExports = {
    httpReq: IHttpReq;
};

/**
 * Creates a provider factory that registers a request-bound `ProxyHttpReq`.
 *
 * On container init, adds middleware to `httpRouter` that stores the current
 * request in `executionContext`. The `httpReq` token reads that request on
 * each access.
 *
 * @param settings - Provider settings.
 * @returns A provider factory exposing the `httpReq` token.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Derivables
 */
export function httpReqProvider(
    settings: HttpReqProviderSettings,
): ProviderFactory<HttpReqExports> {
    const { executionContext, httpRouter } = settings;
    const httpReq = contextToken<IHttpReq>("CURRENT_HTTP_REQ");
    return (container) => {
        container.onAfterInit({ httpRouter, executionContext }, (deps) => {
            deps.httpRouter.use(({ req, next }) => {
                return deps.executionContext.run(async () => {
                    deps.executionContext.put(httpReq, req);
                    return next();
                });
            });
        });
        return {
            httpReq: container.registerFactory({
                label: ProxyHttpReq.name,
                deps: {
                    executionContext,
                },
                factory: (deps) => {
                    return new ProxyHttpReq({
                        get: () => {
                            return deps.executionContext.getOrFail(httpReq);
                        },
                    });
                },
            }),
        };
    };
}
