/**
 * @module HttpRouter
 */

import { httpReqProvider } from "@/http-router/implementations/derivables/http-req-provider/_module.js";
import { httpRouterProvider } from "@/http-router/implementations/derivables/http-router-provider/_module.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { HttpReqExports } from "@/http-router/implementations/derivables/http-req-provider/_module.js";
import type {
    HttpRouterExports,
    HttpRouterProviderSettings,
} from "@/http-router/implementations/derivables/http-router-provider/_module.js";

/**
 * Tokens exposed by {@link httpBundleProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Derivables
 */
export type HttpBundleExports = HttpRouterExports & HttpReqExports;

/**
 * Creates a provider factory that registers both an `HttpRouter` and a
 * request-bound `ProxyHttpReq`, wiring the router token into the request
 * provider.
 *
 * @param settings - Router provider settings.
 * @returns A provider factory exposing the `httpRouter` and `httpReq` tokens.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Derivables
 */
export function httpBundleProvider(
    settings: HttpRouterProviderSettings,
): ProviderFactory<HttpBundleExports> {
    return (container) => {
        const { httpRouter } = container.registerProvider(
            httpRouterProvider(settings),
        );
        const { httpReq } = container.registerProvider(
            httpReqProvider({
                executionContext: settings.executionContext,
                httpRouter,
            }),
        );
        return { httpRouter, httpReq };
    };
}
