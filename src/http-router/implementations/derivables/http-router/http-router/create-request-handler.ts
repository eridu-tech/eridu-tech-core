/**
 * @module HttpRouter
 */
import {
    HttpReq,
    readContext,
} from "@/http-router/implementations/derivables/http-router/_module.js";
import { HttpRes } from "@/http-router/implementations/derivables/http-router/http-res/_module.js";
import { buildHandlerChain } from "@/http-router/implementations/derivables/http-router/http-router/build-handler-chain.js";
import { resolveParams } from "@/http-router/implementations/derivables/http-router/http-router/resolve-params.js";
import { resolveRoute } from "@/http-router/implementations/derivables/http-router/http-router/resolve-route.js";

import type { Router } from "hono/router";

import type { WinterTcRequestHandler } from "@/http-router/contracts/_module-exports.js";
import type { RouterEntry } from "@/http-router/implementations/derivables/http-router/http-router/types.js";

/**
 * Creates the WinterTC request handler that resolves the route, runs the
 * handler chain, and builds the Web API `Response`.
 *
 * @internal
 */
export function createWinterTcRequestHandler(
    router: Router<RouterEntry>,
): WinterTcRequestHandler {
    return async (request) => {
        const routeResult = resolveRoute({
            router,
            url: request.url,
            method: request.method,
        });
        if (routeResult === null) {
            return HttpRes.notFound().buildWebRes();
        }

        const { endpointMatch, middlewareMatches, paramsStash } = routeResult;

        const rawParams = resolveParams(endpointMatch[1], paramsStash);
        const httpReq = HttpReq.fromWebReq(request, {
            internalRawParams: rawParams,
            internalContext: readContext(request),
        });
        const httpRes = await buildHandlerChain({
            request: httpReq,
            endpointMatch,
            middlewareMatches,
        });

        return httpRes.buildWebRes();
    };
}
