/**
 * @module Middleware
 */

import { enhance } from "@/middleware/implementations/enhance-factory/_module.js";
import {
    callInvocable,
    copyObj,
    getConstructorName,
    resolveOneOrMore,
} from "@/utilities/_module-exports.js";

import type {
    Plugin,
    WithPlugin,
    Enhance,
    PluginEnhance,
} from "@/middleware/contracts/_module-exports.js";
import type { OneOrMore } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export function withPluginFactory(enhance_: Enhance): WithPlugin {
    return <TInstance extends object>(
        instance: TInstance,
        plugins: OneOrMore<Plugin<NoInfer<TInstance>>>,
    ): TInstance => {
        const copyOfInstance = copyObj(instance);
        for (const plugin of resolveOneOrMore(plugins).reverse()) {
            const pluginEnhance: PluginEnhance<TInstance> = (
                field,
                middlewares,
            ) => {
                enhance_(copyOfInstance, field, middlewares);
            };
            callInvocable(plugin, {
                enhance: pluginEnhance,
                adapter: copyOfInstance,
                className: getConstructorName(instance),
            });
        }
        return copyOfInstance;
    };
}

/**
 * Default {@link WithPlugin} implementation.
 *
 * Applies plugins to a copy of the instance, leaving the original untouched. Plugins run
 * in reverse order so the first listed plugin wraps outermost.
 *
 * IMPORT_PATH: `eridu-tech/middleware`
 * @group Implementations
 */
export const withPlugin = withPluginFactory(enhance);
