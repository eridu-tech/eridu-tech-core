/**
 * @module HttpRouter
 */
import type {
    HttpMiddleware,
    IMiddlewareBuilder,
} from "@/http-router/contracts/_module-exports.js";

/**
 * @internal
 */
export class MiddlewareBuilder implements IMiddlewareBuilder {
    readonly #middlewares: Array<HttpMiddleware>;

    constructor(middlewares: Array<HttpMiddleware>) {
        this.#middlewares = middlewares;
    }

    use(middleware: HttpMiddleware): IMiddlewareBuilder {
        this.#middlewares.push(middleware);
        return this;
    }
}
