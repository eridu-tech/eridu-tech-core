/**
 * @module HttpRouter
 */
import { withPrefix } from "@/http-router/implementations/derivables/http-router/http-router/with-prefix.js";
import { UnexpectedError } from "@/utilities/_module-exports.js";

import type { ParamIndexMap, Params, ParamStash, Router } from "hono/router";

import type {
    EndpointEntry,
    MiddlewareEntry,
    RouterEntry,
} from "@/http-router/implementations/derivables/http-router/http-router/types.js";

/**
 * @internal
 */
export type EndpointMatch = [EndpointEntry, Params | ParamIndexMap];

/**
 * @internal
 */
export type MiddlewareMatch = [MiddlewareEntry, Params | ParamIndexMap];

/**
 * @internal
 */
export type ResolveRouteReturn = {
    endpointMatch: EndpointMatch;
    middlewareMatches: Array<MiddlewareMatch>;
    paramsStash: ParamStash | undefined;
};

/**
 * @internal
 */
export type ResolveRouteSettings = {
    router: Router<RouterEntry>;
    method: string;
    url: string;
};

/**
 * Matches the request against the router and splits the matches into the
 * endpoint and the middleware that should run before it.
 *
 * @internal
 */
export function resolveRoute(
    settings: ResolveRouteSettings,
): ResolveRouteReturn | null {
    const { router, method, url } = settings;
    const urlObj = new URL(url);
    // Joining the path name with an empty sub-path canonicalizes it, so a
    // request to "/users/" resolves to the same route as "/users".
    const routePath = withPrefix(urlObj.pathname, "");
    const result = router.match(method.toLowerCase(), routePath);
    const [matches, paramsStash] = result;

    const index = matches.findIndex(
        ([routerEntry]) => routerEntry.type === "endpoint",
    );
    const endpointMatch = matches[index];
    if (endpointMatch === undefined) {
        return null;
    }
    if (endpointMatch[0].type === "middleware") {
        throw UnexpectedError.create(
            "Internal router error: unexpected middleware entry at endpoint position.",
        );
    }

    const middlewareMatches = matches
        .slice(0, index)
        .filter(([routerEntry]) => routerEntry.type === "middleware");

    return {
        endpointMatch: endpointMatch as EndpointMatch,
        middlewareMatches: middlewareMatches as Array<MiddlewareMatch>,
        paramsStash,
    };
}
