/**
 * @module HttpRouter
 */

import { isInvocable } from "@/utilities/_module-exports.js";

import type {
    DiToken,
    IServiceResolver,
} from "@/di/contracts/_module-exports.js";
import type {
    HttpMiddleware,
    IHttpEndpoint,
    IHttpRouter,
    IHttpRouterBase,
    WinterTcRequestHandler,
} from "@/http-router/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyHttpRouter}.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/di"`
 * @group Derivables
 */
export type ProxyHttpRouterSettings = {
    container: Pick<IServiceResolver, "resolveOrFail">;
    routerToken: DiToken<IHttpRouter>;
};

/**
 * An {@link IHttpRouter} that resolves the underlying router from a
 * dependency-injection container.
 *
 * Construct the proxy with a {@link ProxyHttpRouterSettings}.
 *
 * The `routerToken` is resolved through the container on every operation via
 * {@link IServiceResolver.resolveOrFail}, and the operation is then delegated to
 * the resolved {@link IHttpRouter}. Because resolution happens lazily, every
 * `LIFETIME` is supported:
 *
 * - `SINGLETON` registrations can be used once `IContainer.init()` has been
 *   awaited.
 * - `SCOPED` registrations are resolved per operation, so the proxy must be used
 *   inside `IContainer.run()`; resolving it outside of a scope throws.
 * - `TRANSIENT` registrations create a new router per operation, so routes
 *   registered through different operations are not shared. Prefer
 *   `SINGLETON` or `SCOPED`.
 *
 * Registration methods return the resolved router, so chained `use`, `endpoint`,
 * and `group` calls stay on that same instance. `fetch` delegates to the router
 * resolved at request time.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/di"`
 * @group Derivables
 */
export class ProxyHttpRouter implements IHttpRouter {
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #routerToken: DiToken<IHttpRouter>;

    readonly fetch: WinterTcRequestHandler = (request) => {
        return this.#resolve().fetch(request);
    };

    constructor(settings: ProxyHttpRouterSettings) {
        this.#container = settings.container;
        this.#routerToken = settings.routerToken;
    }

    use(middleware: HttpMiddleware): IHttpRouterBase {
        return this.#resolve().use(middleware);
    }

    endpoint(endpoint: IHttpEndpoint): IHttpRouterBase {
        return this.#resolve().endpoint(endpoint);
    }

    group(group: Invocable<[], void>): IHttpRouterBase;
    group(prefix: string, group: Invocable<[], void>): IHttpRouterBase;
    group(
        prefixOrGroup: Invocable<[], void> | string,
        group?: Invocable<[], void>,
    ): IHttpRouterBase {
        const router = this.#resolve();

        if (isInvocable(prefixOrGroup)) {
            return router.group(prefixOrGroup);
        }

        if (group !== undefined && typeof prefixOrGroup === "string") {
            return router.group(prefixOrGroup, group);
        }

        throw new TypeError(
            "Invalid arguments: expected a route group function or a prefix string and group function.",
        );
    }

    #resolve(): IHttpRouter {
        return this.#container.resolveOrFail(this.#routerToken);
    }
}
