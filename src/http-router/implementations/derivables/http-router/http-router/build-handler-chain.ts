/**
 * @module HttpRouter
 */
import { HttpReq } from "@/http-router/implementations/derivables/http-router/http-req/_module.js";
import { callInvocable } from "@/utilities/_module-exports.js";

import type {
    HttpHandlerArgs,
    HttpMiddlewareArgs,
    IHttpRes,
    StringInputs,
} from "@/http-router/contracts/_module-exports.js";
import type {
    EndpointMatch,
    MiddlewareMatch,
} from "@/http-router/implementations/derivables/http-router/http-router/resolve-route.js";
import type { InvocableFn, Promisable } from "@/utilities/_module-exports.js";

/**
 * Builds the handler chain (endpoint handler wrapped by the matched
 * middleware) and runs the request through it.
 *
 * @internal
 */
export async function buildHandlerChain(
    request: Request,
    rawParams: StringInputs,
    endpointMatch: EndpointMatch,
    middlewareMatches: Array<MiddlewareMatch>,
): Promise<IHttpRes> {
    const endpoint = endpointMatch[0].endpoint;
    const httpReq = HttpReq.fromWebReq({
        request,
        _rawParams: rawParams,
    });

    const handlerArgs: HttpHandlerArgs = { req: httpReq };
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
