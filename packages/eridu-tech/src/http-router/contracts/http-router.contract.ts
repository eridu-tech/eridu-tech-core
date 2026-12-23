/**
 * @module HttpRouter
 */

import type { HttpHandler } from "@/http-router/contracts/http-handler.contract.js";
import type { HttpMiddleware } from "@/http-router/contracts/http-middleware.contract.js";
import type { HttpMethod } from "@/http-router/contracts/http-req.contract.js";
import type { IWinterTcFetch } from "@/http-router/contracts/winter-tc-fetch.contract.js";
import type { OneOrAtLeastOne, Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * A builder for registering type-safe middleware scoped to a single endpoint.
 *
 * Used within {@link IHttpEndpoint.middlewares} to add middleware that applies
 * only to that specific endpoint. This keeps middleware isolated and prevents
 * it from affecting other routes.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type IMiddlewareBuilder = {
    /**
     * Registers a middleware handler that applies only to the endpoint being
     * defined.
     *
     * @param middleware - The middleware handler.
     * @returns The builder instance for chaining.
     */
    use(middleware: HttpMiddleware): IMiddlewareBuilder;
};

/**
 * Defines a single HTTP endpoint registration.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type IHttpEndpoint = {
    /**
     * The URL path pattern for this endpoint.
     */
    url: string;

    /**
     * The HTTP method(s) this endpoint responds to.
     *
     * @default
     * ```ts
     * [
     *  "CONNECT",
     *  "DELETE",
     *  "GET",
     *  "HEAD",
     *  "OPTIONS",
     *  "PATCH",
     *  "POST",
     *  "PUT",
     *  "TRACE",
     * ]
     * ```
     */
    method?: OneOrAtLeastOne<HttpMethod>;

    /**
     * The handler that processes requests to this endpoint.
     */
    handler: HttpHandler;

    /**
     * Middleware handlers that apply **only to this endpoint**.
     * Receives an {@link IMiddlewareBuilder} used to register the handlers.
     * Prefer this over {@link IHttpRouterBase.use} when the middleware is
     * specific to a single route — it keeps middleware scoped and avoids
     * unintended side effects on other endpoints.
     */
    middlewares?: Invocable<[builder: IMiddlewareBuilder], void>;
};

/**
 * A helper function that types an {@link IHttpEndpoint} definition.
 *
 * It returns the given endpoint unchanged; use it to type-check inline
 * endpoint objects against {@link IHttpEndpoint} without annotating them
 * manually.
 *
 * @param endpoint - The endpoint definition.
 * @returns The same endpoint definition.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export function defineHttpEndpoint(endpoint: IHttpEndpoint): IHttpEndpoint {
    return endpoint;
}

/**
 * The base HTTP router interface providing route registration methods
 * ({@link IHttpRouterBase.use}, {@link IHttpRouterBase.endpoint},
 * {@link IHttpRouterBase.group}) without the WinterTC {@link IWinterTcFetch.fetch}
 * boundary.
 *
 * Separated from {@link IHttpRouter} so a group callback can keep using the
 * same registration API without exposing a second `fetch` entry point. The
 * full router is `IHttpRouter = IHttpRouterBase & IWinterTcFetch`.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type IHttpRouterBase = {
    /**
     * Registers a type-safe middleware handler that applies to
     * **multiple routes**.
     *
     * Use this method for cross-cutting concerns like authentication,
     * logging, or rate-limiting that should run across several endpoints.
     *
     * For middleware that should run on only one endpoint, set the
     * {@link IHttpEndpoint.middlewares} property directly on that
     * endpoint definition instead — this scopes the middleware to that
     * route alone and prevents it from affecting other endpoints.
     *
     * @param middleware - The middleware handler.
     * @returns The router instance for chaining.
     */
    use(middleware: HttpMiddleware): IHttpRouterBase;

    /**
     * Registers a single endpoint.
     *
     * @param endpoint - The endpoint definition.
     * @returns The router instance for chaining.
     */
    endpoint(endpoint: IHttpEndpoint): IHttpRouterBase;

    /**
     * Groups a set of routes together.
     *
     * The callback receives no arguments — register routes through the same
     * router instance. The group state (prefix and inherited middlewares) is
     * carried in the execution context while the callback runs, so
     * {@link IHttpRouterBase.endpoint} and {@link IHttpRouterBase.use} calls
     * made inside it pick it up.
     *
     * @param group - A callback that registers routes on the same router.
     * @returns The router instance for chaining.
     */
    group(group: Invocable<[], void>): IHttpRouterBase;

    /**
     * Groups a set of routes under a path prefix.
     *
     * The callback receives no arguments — register routes through the same
     * router instance. The prefix is combined with the enclosing group's
     * prefix and stored in the execution context while the callback runs.
     *
     * @param prefix - The URL prefix for this route group (e.g. "/api/v1").
     * @param group - A callback that registers routes on the same router.
     * @returns The router instance for chaining.
     */
    group(prefix: string, group: Invocable<[], void>): IHttpRouterBase;
};

/**
 * The full HTTP router interface combining the route registration API
 * from {@link IHttpRouterBase} with the WinterTC {@link IWinterTcFetch.fetch}
 * boundary for handling incoming requests.
 *
 * This is the primary type users interact with — it exposes both
 * {@link IHttpRouterBase.use | use}, {@link IHttpRouterBase.endpoint | endpoint},
 * {@link IHttpRouterBase.group | group} for defining routes, and
 * {@link IWinterTcFetch.fetch | fetch} for dispatching requests.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type IHttpRouter = IHttpRouterBase & IWinterTcFetch;
