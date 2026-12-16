/**
 * @module HttpRouter
 */

import { ProxyHttpReq } from "@/http-router/implementations/derivables/proxy-http-req/_module.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    WithTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type {
    IHttpReq,
    IHttpRouter,
} from "@/http-router/contracts/_module-exports.js";

/**
 * Settings for {@link httpReqProvider}.
 *
 * All three settings are DI tokens resolved from the container:
 *
 * - `executionContext` — Stores the current request during handling.
 * - `httpRouter` — Router where the request-binding middleware is registered.
 * - `httpReq` — Token used to store and retrieve the current request.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Derivables
 */
export type HttpReqProviderSettings = WithTokenDeps<{
    executionContext: IExecutionContext;
    httpRouter: IHttpRouter;
    httpReq: IHttpReq;
}> &
    EnhancerSetting<IHttpReq>;

/**
 * The tokens exposed by {@link httpReqProvider}.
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
 * On container init, registers middleware with `httpRouter.use` that stores
 * the current request under the `httpReq` token inside
 * `executionContext.run`.
 *
 * The exposed `httpReq` token resolves to a `ProxyHttpReq` that reads the
 * active request from the execution context on every access.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `httpReq` token.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Derivables
 */
export function httpReqProvider(
    settings: HttpReqProviderSettings,
): ProviderFactory<HttpReqExports> {
    const { executionContext, httpReq, httpRouter, enhance } = settings;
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
                enhance,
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
