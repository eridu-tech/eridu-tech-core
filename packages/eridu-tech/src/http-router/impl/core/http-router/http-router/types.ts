import type { HttpMiddleware, IHttpEndpoint } from "@/http-router/contracts/_module-exports.js";

/**
 *
 *
 */
export type MiddlewareEntry = {
    type: "middleware";
    middleware: HttpMiddleware;
};

/**
 *
 *
 */
export type EndpointEntry = {
    type: "endpoint";
    endpoint: IHttpEndpoint;
};

/**
 *
 *
 */
export type RouterEntry = MiddlewareEntry | EndpointEntry;
