/**
 * @module HttpRouter
 */
import { RegExpRouter } from "hono/router/reg-exp-router";
import { SmartRouter } from "hono/router/smart-router";
import { TrieRouter } from "hono/router/trie-router";

import { Context } from "@/execution-context/implementations/derivables/execution-context/context.js";
import { HttpError } from "@/http-router/contracts/_module-exports.js";
import { HttpReq } from "@/http-router/implementations/derivables/http-router/http-req/_module.js";
import { HttpRes } from "@/http-router/implementations/derivables/http-router/http-res/_module.js";
import {
    createHttpResHelpers,
    httpResHelpers,
} from "@/http-router/implementations/derivables/http-router/http-res-helpers.js";
import { HttpRouterBase } from "@/http-router/implementations/derivables/http-router/http-router-base.js";
import { withPrefix } from "@/http-router/implementations/derivables/http-router/with-prefix.js";
import { use } from "@/http-router/implementations/middlewares/_module-exports.js";
import {
    callInvocable,
    isInvocable,
    UnexpectedError,
    ValidationError,
} from "@/utilities/_module-exports.js";

import type { ParamIndexMap, Params, ParamStash, Router } from "hono/router";

import type {
    HttpMiddleware,
    HttpRouteGroup,
    IHttpEndpoint,
    IHttpRouter,
    IHttpRouterBase,
    StringInputs,
    IHttpRes,
    WinterTcMiddleware,
    WinterTcRequestHandler,
    HttpHandlerArgs,
    HttpMiddlewareArgs,
    HttpHandlerFn,
} from "@/http-router/contracts/_module-exports.js";
import type {
    EndpointEntry,
    MiddlewareEntry,
    RouterEntry,
} from "@/http-router/implementations/derivables/http-router/types.js";
import type {
    InvocableFn,
    OneOrMore,
    Promisable,
} from "@/utilities/_module-exports.js";

/**
 * Configuration options for {@link HttpRouter}.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Implementations
 */
export type HttpRouterSettings = {
    /**
     * A Hono router instance.
     * @default
     * ```ts
     * import { RegExpRouter } from "hono/router/reg-exp-router";
     * import { SmartRouter } from "hono/router/smart-router";
     * import { TrieRouter } from "hono/router/trie-router";
     *
     * new SmartRouter({
     *   routers: [new RegExpRouter(), new TrieRouter()],
     * })
     * ```
     */
    router: Router<RouterEntry>;

    /**
     * One or more WinterTC middleware functions or objects to apply to
     * every incoming request before route matching.
     *
     * These run at the top level of the router, before any route-specific
     * middlewares or endpoint handlers. Useful for cross-cutting concerns
     * such as logging, CORS, authentication, or request timing.
     */
    middlewares?: OneOrMore<WinterTcMiddleware>;

    /**
     * A path prefix that is prepended to every route registered on this
     * router, including routes registered through
     * {@link IHttpRouterBase.group} and {@link IHttpRouterBase.endpoint}.
     *
     * Use it to mount the router under a sub-path without repeating the
     * prefix on every endpoint.
     *
     * @default
     * ```ts
     * "/"
     * ```
     */
    baseUrl?: string;
};

/**
 * A pre-configured default Hono router adapter combining {@link https://github.com/honojs/router | RegExpRouter}
 * and {@link https://github.com/honojs/router | TrieRouter} via {@link https://github.com/honojs/router | SmartRouter}.
 *
 * `SmartRouter` automatically selects the best matching router for each route,
 * providing optimized routing performance across different URL patterns.
 *
 * @default
 * ```ts
 * new SmartRouter({
 *   routers: [new RegExpRouter(), new TrieRouter()],
 * })
 * ```
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Implementations
 */
export function defaultHttpRouterAdapter(): Router<RouterEntry> {
    return new SmartRouter<RouterEntry>({
        routers: [new RegExpRouter(), new TrieRouter()],
    });
}

/**
 * The default implementation of {@link IHttpRouter} and {@link IWinterTcFetch}.
 *
 * Implements the **Winter TC fetch object standard**, which means it exposes a
 * standard `fetch(request): Response` signature. This allows it to be easily
 * integrated directly into frameworks that support the fetch API, such as:
 * Next.js, Nuxt, SvelteKit, AnalogJS, TanStack Start, SolidStart, and Hono's
 * runtime adapters (Node.js, Bun, Deno, AWS lambda, Azure Functions, Google Cloud Run etc.).
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Implementations
 */

/**
 * @internal
 */
type EndpointMatch = [EndpointEntry, Params | ParamIndexMap];

/**
 * @internal
 */
type MiddlewareMatch = [MiddlewareEntry, Params | ParamIndexMap];

/**
 * @internal
 */
type ResolveRouteReturn = {
    endpointMatch: EndpointMatch;
    middlewareMatches: Array<MiddlewareMatch>;
    paramsStash: ParamStash | undefined;
};

/**
 * @group Implementations
 */
export class HttpRouter implements IHttpRouter {
    readonly #router: Router<RouterEntry>;
    readonly #httpRouterBase: HttpRouterBase;
    readonly #middlewares: OneOrMore<WinterTcMiddleware>;

    readonly fetch: WinterTcRequestHandler;

    /**
     * Creates a new `HttpRouter` instance.
     *
     * @param settings - Configuration options for the router.
     */
    constructor(settings: HttpRouterSettings) {
        const { router, middlewares = [], baseUrl = "/" } = settings;

        this.#router = router;
        this.#middlewares = middlewares;
        this.#httpRouterBase = new HttpRouterBase(baseUrl, [], this.#router);
        const handleRequest = use(async (req) => {
            const routeResult = HttpRouter.#resolveRoute(this.#router, req);
            if (routeResult === null) {
                return httpResHelpers.notFound().buildWebRes();
            }

            const { endpointMatch, middlewareMatches, paramsStash } =
                routeResult;

            const rawParams = HttpRouter.#resolveParams(
                endpointMatch[1],
                paramsStash,
            );

            const httpRes = await HttpRouter.#buildHandlerChain(
                req,
                rawParams,
                endpointMatch,
                middlewareMatches,
            );

            return httpRes.buildWebRes();
        }, this.#middlewares);

        this.fetch = async (request) => {
            try {
                return await handleRequest(request);
            } catch (error: unknown) {
                return HttpRouter.#errorToWebRes(error);
            }
        };
    }

    /**
     * Adapts a Winter TC request handler into an `HttpHandlerFn` that can be
     * used with `HttpRouter.endpoint()`.
     *
     * Winter TC handlers use the standard fetch signature
     * `(request: Request) => Promise<Response>`, while `HttpRouter` endpoint
     * handlers receive the richer `HttpHandlerArgs` interface. This method
     * bridges the two by passing `args.req.webReq` (the underlying Web API
     * `Request`) to the Winter TC handler and converting the returned
     * `Response` back via `args.fromWebRes()`.
     *
     * @param winterTcHandler - A Winter TC handler function conforming to
     *   `WinterTcRequestHandler` (`(request: Request) => Promise<Response>`).
     * @returns An `HttpHandlerFn` suitable for use in `router.endpoint()`.
     */
    static fromWinterTcHandler(
        winterTcHandler: WinterTcRequestHandler,
    ): HttpHandlerFn {
        return async (args) => {
            const response = await winterTcHandler(args.req.webReq);
            return args.fromWebRes(response);
        };
    }

    static #errorToWebRes(error: unknown): Response {
        if (error instanceof ValidationError) {
            throw HttpError.create({
                message: error.message,
                status: "400",
                details: error.issues,
            });
        }

        if (!(error instanceof HttpError)) {
            return httpResHelpers
                .text("Unexpected error occurred")
                .setStatus(500)
                .buildWebRes();
        }

        const response = httpResHelpers
            .json({
                name: error.name,
                status: error.status,
                message: error.message,
                details: error.details,
            })
            .setStatus(error.status);

        for (const [key, value] of Object.entries(error.headers)) {
            if (value !== undefined) {
                response.setHeader(key, value);
            }
        }

        return response.buildWebRes();
    }

    static #resolveRoute(
        router: Router<RouterEntry>,
        request: Request,
    ): ResolveRouteReturn | null {
        const url = new URL(request.url);
        // Joining the path name with an empty sub-path canonicalizes it, so a
        // request to "/users/" resolves to the same route as "/users".
        const routePath = withPrefix(url.pathname, "");
        const result = router.match(request.method.toLowerCase(), routePath);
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

    static #isParamIndexMap(map: Params | ParamIndexMap): map is ParamIndexMap {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        const [firstValue] = Object.values(map);
        return firstValue !== undefined && typeof firstValue === "number";
    }

    static #resolveParams(
        paramMap: Params | ParamIndexMap,
        paramsStash: ParamStash | undefined,
    ): StringInputs {
        if (
            paramsStash !== undefined &&
            HttpRouter.#isParamIndexMap(paramMap)
        ) {
            return Object.fromEntries(
                Object.entries(paramMap).map(([name, index]) => [
                    name,
                    paramsStash[index],
                ]),
            );
        }
        return paramMap as StringInputs;
    }

    static async #buildHandlerChain(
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
        const httpRes = new HttpRes();
        const context = new Context(new Map());

        const handlerArgs: HttpHandlerArgs = {
            req: httpReq,
            res: httpRes,
            context,
            ...createHttpResHelpers(httpRes),
        };
        let chain: InvocableFn<[], Promisable<IHttpRes>> = () => {
            return callInvocable(endpoint.handler, handlerArgs);
        };

        for (const middlewareEntry of [...middlewareMatches].reverse()) {
            const middleware = middlewareEntry[0].middleware;
            const nextHandler = chain;
            chain = () => {
                const middlewareArgs: HttpMiddlewareArgs = {
                    ...handlerArgs,
                    req: httpReq,
                    next: () => nextHandler(),
                };
                return callInvocable(middleware, middlewareArgs);
            };
        }

        return await chain();
    }

    use(middleware: HttpMiddleware): IHttpRouterBase {
        return this.#httpRouterBase.use(middleware);
    }

    endpoint(endpoint: IHttpEndpoint): IHttpRouterBase {
        return this.#httpRouterBase.endpoint(endpoint);
    }

    group(group: HttpRouteGroup): IHttpRouterBase;
    group(prefix: string, group: HttpRouteGroup): IHttpRouterBase;
    group(
        prefixOrGroup: string | HttpRouteGroup,
        group?: HttpRouteGroup,
    ): IHttpRouterBase {
        if (isInvocable(prefixOrGroup)) {
            return this.#httpRouterBase.group(prefixOrGroup);
        }

        if (group !== undefined && typeof prefixOrGroup === "string") {
            return this.#httpRouterBase.group(prefixOrGroup, group);
        }

        throw new TypeError(
            "Invalid arguments: expected a route group function or a prefix string and group function.",
        );
    }
}
