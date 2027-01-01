import { httpReqProvider } from "@/http-router/impl/core/http-req-provider/_module.js";
import { httpResProvider } from "@/http-router/impl/core/http-res-provider/_module.js";
import { httpRouterProvider } from "@/http-router/impl/core/http-router-provider/_module.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { HttpReqExports } from "@/http-router/impl/core/http-req-provider/_module.js";
import type { HttpResExports } from "@/http-router/impl/core/http-res-provider/_module.js";
import type {
    HttpRouterExports,
    HttpRouterProviderSettings,
} from "@/http-router/impl/core/http-router-provider/_module.js";

/**
 * Tokens exposed by {@link httpBundleProvider}.
 *
 * Includes the `httpRouter`, `httpReq`, and `httpRes` tokens.
 */
export type HttpBundleExports = HttpRouterExports & HttpReqExports & HttpResExports;

/**
 * Creates a provider factory that registers an `HttpRouter`, a `ProxyHttpReq`
 * bound to the active request, and a `ProxyHttpRes` bound to the active
 * response.
 *
 * Registers the router provider and wires its token into both the request and
 * response providers.
 *
 * @param settings - Router provider settings.
 * @returns A provider factory exposing the `httpRouter`, `httpReq`, and `httpRes` tokens.
 */
export function httpBundleProvider(
    settings: HttpRouterProviderSettings,
): ProviderFactory<HttpBundleExports> {
    return (container) => {
        const { httpRouter } = container.registerProvider(httpRouterProvider(settings));
        const { httpReq } = container.registerProvider(
            httpReqProvider({
                executionContext: settings.executionContext,
                httpRouter,
            }),
        );
        const { httpRes } = container.registerProvider(
            httpResProvider({
                executionContext: settings.executionContext,
                httpRouter,
            }),
        );
        return { httpRouter, httpReq, httpRes };
    };
}
