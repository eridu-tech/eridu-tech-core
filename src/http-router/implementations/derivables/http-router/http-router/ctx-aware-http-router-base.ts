/* eslint-disable @typescript-eslint/prefer-return-this-type */
/**
 * @module HttpRouter
 */
import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { callInvocable, isInvocable } from "@/utilities/_module-exports.js";

import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type {
    HttpMiddleware,
    IHttpEndpoint,
    IHttpRouterBase,
} from "@/http-router/contracts/_module-exports.js";
import type { HttpRouterBase } from "@/http-router/implementations/derivables/http-router/http-router/http-router-base.js";
import type { Invocable } from "@/utilities/_module-exports.js";

/**
 * A context aware {@link IHttpRouterBase} that keeps a group's prefix and
 * inherited middlewares in the execution context while its callback runs.
 *
 * A group callback receives no router, so it registers routes through the same
 * instance. Every registration resolves the base of the currently active group
 * from the execution context, which makes nesting work and keeps groups from
 * leaking into each other.
 *
 * @internal
 */
export class CtxAwareHttpRouterBase implements IHttpRouterBase {
    static readonly #HTTP_ROUTER_GROUP =
        contextToken<HttpRouterBase>("HTTP_ROUTER_GROUP");

    readonly #executionContext: IExecutionContext;
    readonly #base: HttpRouterBase;

    constructor(executionContext: IExecutionContext, base: HttpRouterBase) {
        this.#executionContext = executionContext;
        this.#base = base;
    }

    #current(): HttpRouterBase {
        return this.#executionContext.getOr(
            CtxAwareHttpRouterBase.#HTTP_ROUTER_GROUP,
            this.#base,
        );
    }

    use(middleware: HttpMiddleware): IHttpRouterBase {
        this.#current().use(middleware);
        return this;
    }

    endpoint(endpoint: IHttpEndpoint): IHttpRouterBase {
        this.#current().endpoint(endpoint);
        return this;
    }

    #runInScope(scoped: HttpRouterBase, group: Invocable<[], void>): void {
        this.#executionContext.run(() => {
            this.#executionContext.put(
                CtxAwareHttpRouterBase.#HTTP_ROUTER_GROUP,
                scoped,
            );
            callInvocable(group);
        });
    }

    group(group: Invocable<[], void>): IHttpRouterBase;
    group(prefix: string, group: Invocable<[], void>): IHttpRouterBase;
    group(
        prefixOrGroup: Invocable<[], void> | string,
        group?: Invocable<[], void>,
    ): IHttpRouterBase {
        const current = this.#current();

        if (isInvocable(prefixOrGroup)) {
            current.group((scoped) => {
                this.#runInScope(scoped, prefixOrGroup);
            });
            return this;
        }

        if (group !== undefined && typeof prefixOrGroup === "string") {
            current.group(prefixOrGroup, (scoped) => {
                this.#runInScope(scoped, group);
            });
            return this;
        }

        throw new TypeError(
            "Invalid arguments: expected a route group function or a prefix string and group function.",
        );
    }
}
