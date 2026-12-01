/**
 * @module Middleware
 */

import type {
    InferMethodNames,
    InferParameters,
    InferReturn,
} from "@/middleware/contracts/enhance.contract.js";
import type { Middleware } from "@/middleware/contracts/use.contract.js";
import type {
    InvocableFn,
    IInvocableObject,
    OneOrMore,
} from "@/utilities/_module-exports.js";

/**
 * Applies middleware to a method of the plugin's instance.
 *
 * Plugins call it as `enhance(field, middlewares)`; the target instance is supplied
 * by {@link WithPlugin}.
 *
 * @typeParam TInstance - Type of the instance being configured
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type PluginEnhance<TInstance> = <
    TField extends InferMethodNames<TInstance>,
>(
    field: TField,
    middlewares: OneOrMore<
        Middleware<
            InferParameters<TInstance[TField]>,
            InferReturn<TInstance[TField]>
        >
    >,
) => void;

/**
 * Arguments passed to every plugin.
 *
 * @typeParam TInstance - Type of the instance being configured
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type PluginArgs<TInstance = unknown> = [
    arg: {
        /** Instance-bound {@link PluginEnhance} for wrapping methods. */
        enhance: PluginEnhance<TInstance>;

        /** Copy of the instance being configured. */
        adapter: TInstance;

        /** Name of the instance's class. */
        className: string;
    },
];

/**
 * Function-form plugin.
 *
 * Suited to simple, stateless configuration. Use {@link IPluginObject} when the
 * plugin needs its own state or dependencies.
 *
 * @typeParam TInstance - Type of the instance being configured
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type PluginFn<TInstance> = InvocableFn<PluginArgs<TInstance>, void>;

/**
 * Object-form plugin with an `invoke` method.
 *
 * Use it when the plugin carries state, configuration or dependencies.
 *
 * @typeParam TInstance - Type of the instance being configured
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type IPluginObject<TInstance> = IInvocableObject<
    PluginArgs<TInstance>,
    void
>;

/**
 * A plugin, as a function ({@link PluginFn}) or an object ({@link IPluginObject}).
 *
 * @typeParam TInstance - Type of the instance being configured
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type Plugin<TInstance> = PluginFn<TInstance> | IPluginObject<TInstance>;

/**
 * Applies one or more plugins to an instance.
 *
 * Plugins run last-to-first, so the first listed plugin wraps outermost. Each receives
 * an object with an instance-bound {@link PluginEnhance}, the configured copy and the
 * class name.
 *
 * @typeParam TInstance - Type of the instance being configured
 *
 * @param instance - Instance to configure; it is not modified
 * @param plugins - A single plugin or iterable of plugins
 *
 * @returns A configured copy of `instance`
 *
 * @see {@link Plugin | `Plugin`}
 * @see {@link PluginEnhance | `PluginEnhance`}
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type WithPlugin = <TInstance extends object>(
    instance: TInstance,
    plugins: OneOrMore<Plugin<NoInfer<TInstance>>>,
) => TInstance;
