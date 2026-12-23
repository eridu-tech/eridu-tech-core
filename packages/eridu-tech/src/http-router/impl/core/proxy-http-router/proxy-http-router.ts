/**
 * @module HttpRouter
 */

import { isInvocable } from "@/utilities/impl/core/_module-exports.js";

import type {
    HttpMiddleware,
    IHttpEndpoint,
    IHttpRouter,
    IHttpRouterBase,
    WinterTcRequestHandler,
} from "@/http-router/contracts/_module-exports.js";
import type { ProxyResolverSettings } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyHttpRouter}.
 *
 * `get` is invoked to obtain the underlying router on every operation.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Derivables
 */
export type ProxyHttpRouterSettings = ProxyResolverSettings<IHttpRouter>;

/**
 * An {@link IHttpRouter} that delegates to a router resolved through the `get`
 * callback.
 *
 * This class can be used as a container proxy.
 *
 * Registration methods apply the call to the router resolved at that moment and
 * return this proxy as an {@link IHttpRouterBase}, so a `use`, `endpoint`, or
 * `group` chain keeps resolving through the callback. `fetch` delegates to the
 * router resolved at request time.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Derivables
 */
export class ProxyHttpRouter implements IHttpRouter {
    readonly #settings: ProxyHttpRouterSettings;

    #resolve(): IHttpRouter {
        return this.#settings.get();
    }

    readonly fetch: WinterTcRequestHandler = (request) => {
        return this.#resolve().fetch(request);
    };

    constructor(settings: ProxyHttpRouterSettings) {
        this.#settings = settings;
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
