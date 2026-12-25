import type { HttpMiddleware, IHttpEndpoint } from "@/http-router/contracts/_module-exports.js";

/**
 * Router entry that stores a middleware for a route.
 */
export type MiddlewareEntry = {
    /**
     * Discriminant that identifies this entry as a middleware entry.
     */
    type: "middleware";

    /**
     * Middleware that runs for requests matching the route.
     */
    middleware: HttpMiddleware;
};

/**
 * Router entry that stores the endpoint for a route.
 */
export type EndpointEntry = {
    /**
     * Discriminant that identifies this entry as an endpoint entry.
     */
    type: "endpoint";

    /**
     * Endpoint that handles requests matching the route.
     */
    endpoint: IHttpEndpoint;
};

/**
 * Entry stored in the router for a route. A route can have middleware entries
 * and one endpoint entry. Middleware entries run before the endpoint entry.
 */
export type RouterEntry = MiddlewareEntry | EndpointEntry;
