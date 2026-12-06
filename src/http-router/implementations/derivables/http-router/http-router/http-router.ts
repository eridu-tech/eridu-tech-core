/**
 * @module HttpRouter
 */
import { RegExpRouter } from "hono/router/reg-exp-router";
import { SmartRouter } from "hono/router/smart-router";
import { TrieRouter } from "hono/router/trie-router";

import { HttpRes } from "@/http-router/implementations/derivables/http-router/http-res/_module.js";
import { createRequestHandler } from "@/http-router/implementations/derivables/http-router/http-router/create-request-handler.js";
import { handleErrors } from "@/http-router/implementations/derivables/http-router/http-router/handle-errors.js";
import { HttpRouterBase } from "@/http-router/implementations/derivables/http-router/http-router/http-router-base.js";
import { use } from "@/http-router/implementations/middlewares/_module-exports.js";
import { isInvocable, resolveOneOrMore } from "@/utilities/_module-exports.js";

import type { Router } from "hono/router";

import type {
    HttpMiddleware,
    HttpRouteGroup,
    IHttpEndpoint,
    IHttpRouter,
    IHttpRouterBase,
    WinterTcMiddleware,
    WinterTcRequestHandler,
    HttpHandlerFn,
} from "@/http-router/contracts/_module-exports.js";
import type { RouterEntry } from "@/http-router/implementations/derivables/http-router/http-router/types.js";
import type { OneOrMore } from "@/utilities/_module-exports.js";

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
        const handleRequest = use(createRequestHandler(this.#router), [
            handleErrors(),
            ...resolveOneOrMore(this.#middlewares),
        ]);

        this.fetch = handleRequest;
    }

    /**
     * Adapts a Winter TC request handler into an `HttpHandlerFn` that can be
     * used with `HttpRouter.endpoint()`.
     *
     * Winter TC handlers use the standard fetch signature
     * `(request: Request) => Promise<Response>`, while `HttpRouter` endpoint
     * handlers receive the richer `HttpHandlerArgs` interface. This method
     * bridges the two by passing `req.webReq` (the underlying Web API
     * `Request`) to the Winter TC handler and converting the returned
     * `Response` back via `HttpRes.fromWebRes()`.
     *
     * @param winterTcHandler - A Winter TC handler function conforming to
     *   `WinterTcRequestHandler` (`(request: Request) => Promise<Response>`).
     * @returns An `HttpHandlerFn` suitable for use in `router.endpoint()`.
     */
    static fromWinterTcHandler(
        winterTcHandler: WinterTcRequestHandler,
    ): HttpHandlerFn {
        return async ({ req }) => {
            const response = await winterTcHandler(req.webReq);
            return HttpRes.fromWebRes(response);
        };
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
