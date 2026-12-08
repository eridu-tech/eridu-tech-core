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
 * `container` resolves `resolverToken` on every operation, so register
 * the service as a `SINGLETON` when possible.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/di"`
 * @group Derivables
 */
export type ProxyHttpRouterSettings = {
    container: Pick<IServiceResolver, "resolveOrFail">;
    resolverToken: DiToken<IHttpRouter>;
};

/**
 * An {@link IHttpRouter} that delegates to a router registered in a DI
 * container.
 *
 * The container resolves `resolverToken` on every operation. Register the
 * service as a `SINGLETON` when possible: `SCOPED` registrations must be
 * used inside `IContainer.run()`, and `TRANSIENT` registrations create a
 * new router per operation, so routes are not shared.
 *
 * Registration methods apply the call to the router resolved at that moment and
 * return this proxy as an {@link IHttpRouterBase}, so a `use`, `endpoint`, or
 * `group` chain keeps resolving through the container. `fetch` delegates to the
 * router resolved at request time.
 *
 * IMPORT_PATH: `"eridu-tech/http-router/di"`
 * @group Derivables
 */
export class ProxyHttpRouter implements IHttpRouter {
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<IHttpRouter>;

    #resolve(): IHttpRouter {
        return this.#container.resolveOrFail(this.#resolverToken);
    }

    readonly fetch: WinterTcRequestHandler = (request) => {
        return this.#resolve().fetch(request);
    };

    constructor(settings: ProxyHttpRouterSettings) {
        this.#container = settings.container;
        this.#resolverToken = settings.resolverToken;
    }

    use(middleware: HttpMiddleware): IHttpRouterBase {
        this.#resolve().use(middleware);
        return this;
    }

    endpoint(endpoint: IHttpEndpoint): IHttpRouterBase {
        this.#resolve().endpoint(endpoint);
        return this;
    }

    group(group: Invocable<[], void>): IHttpRouterBase;
    group(prefix: string, group: Invocable<[], void>): IHttpRouterBase;
    group(
        prefixOrGroup: Invocable<[], void> | string,
        group?: Invocable<[], void>,
    ): IHttpRouterBase {
        const router = this.#resolve();

        if (isInvocable(prefixOrGroup)) {
            router.group(prefixOrGroup);
            return this;
        }

        if (group !== undefined && typeof prefixOrGroup === "string") {
            router.group(prefixOrGroup, group);
            return this;
        }

        throw new TypeError(
            "Invalid arguments: expected a route group function or a prefix string and group function.",
        );
    }
}
