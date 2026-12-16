/**
 * @module HttpRouter
 */

import { HttpRouter } from "@/http-router/implementations/derivables/http-router/http-router/http-router.js";

import type {
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { HttpRouterSettings } from "@/http-router/implementations/derivables/http-router/http-router/http-router.js";

/**
 * Settings for {@link httpRouterProvider}.
 *
 * `executionContext` is a DI token; the remaining settings configure the
 * router.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Derivables
 */
export type HttpRouterProviderSettings = ToTokenDeps<
    Pick<HttpRouterSettings, "executionContext">
> &
    Omit<HttpRouterSettings, "executionContext">;

/**
 * Tokens exposed by {@link httpRouterProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Derivables
 */
export type HttpRouterExports = {
    httpRouter: HttpRouter;
};

/**
 * Creates a provider factory that registers an {@link HttpRouter}.
 *
 * @param settings - Provider settings.
 * @returns A provider factory exposing the `httpRouter` token.
 *
 * IMPORT_PATH: `"eridu-tech/http-router"`
 * @group Derivables
 */
export function httpRouterProvider(
    settings: HttpRouterProviderSettings,
): ProviderFactory<HttpRouterExports> {
    const { executionContext, ...rest } = settings;
    return (container) => {
        return {
            httpRouter: container.registerFactory({
                label: HttpRouter.name,
                deps: {
                    executionContext,
                },
                factory: (deps) => {
                    return new HttpRouter({
                        ...rest,
                        executionContext: deps.executionContext,
                    });
                },
            }),
        };
    };
}
