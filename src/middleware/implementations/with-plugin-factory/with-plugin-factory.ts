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
    InferMethodNames,
    Middleware,
    InferParameters,
    InferReturn,
} from "@/middleware/contracts/_module-exports.js";
import type { InvocableFn, OneOrMore } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export function withPluginFactory(enhance_: Enhance): WithPlugin {
    function internalWithPlugin<TInstance extends object>(
        instance: TInstance,
        plugins: OneOrMore<Plugin<NoInfer<TInstance>>>,
    ): TInstance {
        const copyOfInstance = copyObj(instance);
        function pluginEnhance<TField extends InferMethodNames<TInstance>>(
            field: TField,
            middlewares: OneOrMore<
                Middleware<
                    InferParameters<TInstance[TField]>,
                    InferReturn<TInstance[TField]>
                >
            >,
        ): void;
        function pluginEnhance(middlewares: OneOrMore<Middleware>): void;
        function pluginEnhance(field: any, middlewares?: any): any {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
            enhance_(copyOfInstance, field, middlewares);
        }

        for (const plugin of resolveOneOrMore(plugins).reverse()) {
            callInvocable(plugin, {
                enhance: pluginEnhance,
                adapter: copyOfInstance,
                className: getConstructorName(instance),
            });
        }
        return copyOfInstance;
    }

    function withPlugin<TInstance extends object>(
        plugins: OneOrMore<Plugin<NoInfer<TInstance>>>,
    ): InvocableFn<[instance: TInstance], TInstance>;
    function withPlugin<TInstance extends object>(
        instance: TInstance,
        plugins: OneOrMore<Plugin<NoInfer<TInstance>>>,
    ): TInstance;
    function withPlugin<TInstance extends object>(
        instanceOrPlugins: TInstance | OneOrMore<Plugin<NoInfer<TInstance>>>,
        plugins?: OneOrMore<Plugin<NoInfer<TInstance>>>,
    ): TInstance | InvocableFn<[instance: TInstance], TInstance> {
        if (plugins === undefined) {
            return (instance_) => {
                return internalWithPlugin(
                    instance_,
                    instanceOrPlugins as OneOrMore<Plugin<NoInfer<TInstance>>>,
                );
            };
        }

        // eslint-disable-next-line prettier/prettier, @typescript-eslint/no-unsafe-argument
        return internalWithPlugin(instanceOrPlugins as TInstance, plugins as any);
    }
    return withPlugin;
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
