/**
 * @module HttpRouter
 */
import { callInvocable } from "@/utilities/_module-exports.js";

import type {
    HttpHandlerArgs,
    HttpMiddlewareArgs,
    IHttpReq,
    IHttpRes,
} from "@/http-router/contracts/_module-exports.js";
import type {
    EndpointMatch,
    MiddlewareMatch,
} from "@/http-router/implementations/derivables/http-router/http-router/resolve-route.js";
import type { InvocableFn, Promisable } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export type BuildHandlerChainSettings = {
    request: IHttpReq;
    // rawParams: StringInputs;
    endpointMatch: EndpointMatch;
    middlewareMatches: Array<MiddlewareMatch>;
};

/**
 * Builds the handler chain (endpoint handler wrapped by the matched
 * middleware) and runs the request through it.
 *
 * @internal
 */
export async function buildHandlerChain(
    settings: BuildHandlerChainSettings,
): Promise<IHttpRes> {
    const { request, endpointMatch, middlewareMatches } = settings;

    const endpoint = endpointMatch[0].endpoint;
    const handlerArgs: HttpHandlerArgs = { req: request };
    let chain: InvocableFn<[], Promisable<IHttpRes>> = () => {
        return callInvocable(endpoint.handler, handlerArgs);
    };

    for (const middlewareEntry of [...middlewareMatches].reverse()) {
        const middleware = middlewareEntry[0].middleware;
        const nextHandler = chain;
        chain = () => {
            const middlewareArgs: HttpMiddlewareArgs = {
                ...handlerArgs,
                next: () => nextHandler(),
            };
            return callInvocable(middleware, middlewareArgs);
        };
    }

    return await chain();
}
