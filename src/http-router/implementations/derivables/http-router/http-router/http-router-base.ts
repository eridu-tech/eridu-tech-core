/* eslint-disable @typescript-eslint/prefer-return-this-type */
/**
 * @module HttpRouter
 */
import { MiddlewareBuilder } from "@/http-router/implementations/derivables/http-router/http-router/middleware-builder.js";
import { withPrefix } from "@/http-router/implementations/derivables/http-router/http-router/with-prefix.js";
import {
    callInvocable,
    isInvocable,
    resolveOneOrMore,
} from "@/utilities/_module-exports.js";

import type { Router } from "hono/router";

import type {
    HttpMethod,
    HttpMiddleware,
    IHttpEndpoint,
    IHttpRouterBase,
} from "@/http-router/contracts/_module-exports.js";
import type { RouterEntry } from "@/http-router/implementations/derivables/http-router/http-router/types.js";
import type { Invocable } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
const DEFAULT_METHODS: Array<HttpMethod> = [
    "CONNECT",
    "DELETE",
    "GET",
    "HEAD",
    "OPTIONS",
    "PATCH",
    "POST",
    "PUT",
    "TRACE",
];

/**
 * @internal
 */
export class HttpRouterBase {
    readonly #prefix: string;
    readonly #router: Router<RouterEntry>;
    #middlewares: Array<HttpMiddleware>;

    constructor(
        prefix: string,
        middlewares: Array<HttpMiddleware>,
        router: Router<RouterEntry>,
    ) {
        this.#prefix = prefix;
        this.#middlewares = middlewares;
        this.#router = router;
    }

    use(middleware: HttpMiddleware): IHttpRouterBase {
        this.#middlewares = [...this.#middlewares, middleware];
        return this;
    }

    endpoint(endpoint: IHttpEndpoint): IHttpRouterBase {
        const {
            method: methods = DEFAULT_METHODS,
            url,
            middlewares = (builder) => builder,
        } = endpoint;

        const endpointMiddlewares: Array<HttpMiddleware> = [];
        callInvocable(middlewares, new MiddlewareBuilder(endpointMiddlewares));

        const prefixedUrl = withPrefix(this.#prefix, url);

        for (const method of resolveOneOrMore(methods)) {
            const methodLowerCase = method.toLowerCase();

            for (const middleware of this.#middlewares) {
                this.#router.add(methodLowerCase, prefixedUrl, {
                    type: "middleware",
                    middleware,
                });
            }

            for (const middleware of endpointMiddlewares) {
                this.#router.add(methodLowerCase, prefixedUrl, {
                    type: "middleware",
                    middleware,
                });
            }

            this.#router.add(methodLowerCase, prefixedUrl, {
                type: "endpoint",
                endpoint,
            });
        }

        return this;
    }

    group(group: Invocable<[router: HttpRouterBase], void>): IHttpRouterBase;
    group(
        prefix: string,
        group: Invocable<[router: HttpRouterBase], void>,
    ): IHttpRouterBase;
    group(
        prefixOrGroup: Invocable<[router: HttpRouterBase], void> | string,
        group?: Invocable<[router: HttpRouterBase], void>,
    ): IHttpRouterBase {
        if (isInvocable(prefixOrGroup)) {
            callInvocable(
                prefixOrGroup,
                new HttpRouterBase(
                    withPrefix(this.#prefix, "/"),
                    this.#middlewares,
                    this.#router,
                ),
            );
            return this;
        }

        if (group !== undefined && typeof prefixOrGroup === "string") {
            callInvocable(
                group,
                new HttpRouterBase(
                    withPrefix(this.#prefix, prefixOrGroup),
                    this.#middlewares,
                    this.#router,
                ),
            );
            return this;
        }

        throw new TypeError(
            "Invalid arguments: expected a route group function or a prefix string and group function.",
        );
    }
}
