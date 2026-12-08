/**
 * @module HttpRouter
 */
import {
    attachContext,
    readContext,
} from "@/http-router/implementations/derivables/http-router/http-req/http-req.js";
import {
    callInvocable,
    resolveOneOrMore,
} from "@/utilities/_module-exports.js";

import type {
    WinterTcMiddleware,
    WinterTcRequestHandler,
} from "@/http-router/contracts/_module-exports.js";
import type { OneOrMore } from "@/utilities/_module-exports.js";

/**
 * Wraps the `next` handler so the execution context attached to the incoming
 * request is attached to a replacement request the middleware passes on.
 *
 * A middleware may build a new `Request` and hand it to `next()`. The context
 * travels on the request as a symbol property, so without this the downstream
 * middleware and handlers would lose it.
 */
function withForwardedContext(
    request: Request,
    next: WinterTcRequestHandler,
): WinterTcRequestHandler {
    const context = readContext(request);
    return (nextRequest) => {
        if (context === undefined || nextRequest === request) {
            return next(nextRequest);
        }
        return next(attachContext(nextRequest, context));
    };
}

/**
 * Wraps a core {@link WinterTcRequestHandler} with one or more
 * {@link WinterTcMiddleware} functions or objects, producing a new
 * handler that applies the middlewares before delegating to the core.
 *
 * The middlewares are applied in **reverse order** so that the first
 * middleware in the list runs outermost (receives the request first),
 * following the standard onion/chain-of-responsibility pattern.
 *
 * A middleware that replaces the request keeps the execution context of the
 * request it received, so downstream middleware and handlers still see it.
 *
 * @param coreHandler - The innermost handler to invoke after all
 *   middlewares have run. Typically the route-resolution logic.
 * @param middlewares - One or more WinterTC middleware functions or
 *   objects to wrap around the core handler.
 * @returns A new `WinterTcRequestHandler` with the middlewares applied.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Derivables
 */
export function use(
    coreHandler: WinterTcRequestHandler,
    middlewares: OneOrMore<WinterTcMiddleware>,
): WinterTcRequestHandler {
    const middlewareList = resolveOneOrMore(middlewares);

    let handler = coreHandler;
    for (const middleware of [...middlewareList].reverse()) {
        const next = handler;
        handler = (request) => {
            return callInvocable(
                middleware,
                request,
                withForwardedContext(request, next),
            );
        };
    }

    return handler;
}
