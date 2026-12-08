/**
 * @module HttpRouter
 */
import type {
    IInvocableObject,
    InvocableFn,
} from "@/utilities/_module-exports.js";

/**
 * A function that handles an HTTP request using the WinterTC fetch signature.
 *
 * Receives a standard Web API `Request` and returns a promise that resolves
 * with a `Response`. This is the universal handler signature
 * used by WinterTC-compatible runtimes (Node.js, Bun, Deno, Cloudflare
 * Workers, etc.).
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type WinterTcRequestHandler = InvocableFn<
    [request: Request],
    Promise<Response>
>;

/**
 * A function-based WinterTC middleware.
 *
 * Receives the incoming `Request` and a `next` handler to delegate to
 * the downstream handler or middleware in the chain. Returns a promise that
 * resolves with a `Response`.
 *
 * This is the lightweight, functional alternative to
 * {@link IWinterTcMiddlewareObject}.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type WinterTcMiddlewareFn = InvocableFn<
    [request: Request, next: WinterTcRequestHandler],
    Promise<Response>
>;

/**
 * An object-based WinterTC middleware.
 *
 * Implements the WinterTC middleware contract as an invocable object rather
 * than a plain function. Receives the incoming `Request` and a `next` handler,
 * and returns a promise that resolves with a `Response`.
 *
 * This is the object-oriented alternative to {@link WinterTcMiddlewareFn}.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type IWinterTcMiddlewareObject = IInvocableObject<
    [request: Request, next: WinterTcRequestHandler],
    Promise<Response>
>;

/**
 * A discriminated union of WinterTC middleware implementations.
 *
 * Accepts either a function-based ({@link WinterTcMiddlewareFn}) or
 * an object-based ({@link IWinterTcMiddlewareObject}) middleware,
 * allowing consumers to pass either form interchangeably.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type WinterTcMiddleware =
    WinterTcMiddlewareFn | IWinterTcMiddlewareObject;

/**
 * Defines a WinterTC middleware function.
 *
 * A convenience helper that type-checks the provided handler against the
 * {@link WinterTcMiddlewareFn} signature. The parameters of the handler are
 * contextually typed, so the body can be written without explicit annotations.
 *
 * @param handler - A function conforming to {@link WinterTcMiddlewareFn}.
 * @returns The same handler.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export function defineWinterTcMiddleware(
    handler: WinterTcMiddlewareFn,
): WinterTcMiddlewareFn {
    return handler;
}

/**
 * Defines the contract for a WinterTC-compatible `fetch` function.
 *
 * WinterTC is a cross-runtime fetch standard that allows HTTP routers and handlers
 * to be portable across different JavaScript runtimes (Node.js, Bun, Deno, Cloudflare Workers, etc.)
 * by adhering to the standard `fetch` API signature.
 *
 * Implementing this interface ensures that a router can be used as a WinterTC-compatible
 * request handler, enabling seamless integration with WinterTC-based adapters and middleware.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/contracts"`
 * @group Contracts
 */
export type IWinterTcFetch = {
    /**
     * Handles an incoming HTTP request and returns a response.
     *
     * @param request - The standard `Request` object representing the incoming HTTP request.
     * @returns A promise that resolves with the response to send back.
     */
    fetch: WinterTcRequestHandler;
};
