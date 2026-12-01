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
export type PluginEnhance<TInstance> = {
    /**
     * Wraps one method of the instance; its name is kept and callers are unaffected.
     *
     * @typeParam TField - Method of the instance to wrap
     * @param field - Name of the method to wrap
     * @param middlewares - Middleware run in priority order
     * @returns `void`
     */
    <TField extends InferMethodNames<TInstance>>(
        field: TField,
        middlewares: OneOrMore<
            Middleware<
                InferParameters<TInstance[TField]>,
                InferReturn<TInstance[TField]>
            >
        >,
    ): void;

    /**
     * Wraps every method of the instance; JS private (`#`) members are skipped.
     *
     * @param middlewares - Middleware run in priority order
     * @returns `void`
     */
    (middlewares: OneOrMore<Middleware>): void;
};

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
 * Applies plugins to an instance and returns a configured copy.
 *
 * Plugins run last-to-first, so the first listed plugin wraps outermost. Each plugin
 * receives the args described in {@link PluginArgs}.
 *
 * @see {@link Plugin | `Plugin`}
 * @see {@link PluginEnhance | `PluginEnhance`}
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type WithPlugin = {
    /**
     * Applies `plugins` to `instance`.
     *
     * @typeParam TInstance - Type of the instance being configured
     * @param instance - Instance to configure; it is not modified
     * @param plugins - One plugin or an array of plugins
     * @returns A configured copy of `instance`
     */
    <TInstance extends object>(
        instance: TInstance,
        plugins: OneOrMore<Plugin<NoInfer<TInstance>>>,
    ): TInstance;

    /**
     * Curried form: returns a function that applies `plugins` to the instance it is
     * called with.
     *
     * @typeParam TInstance - Type of the instance being configured
     * @param plugins - One plugin or an array of plugins
     * @returns A function that configures and returns the instance it receives
     */
    <TInstance extends object>(
        plugins: OneOrMore<Plugin<NoInfer<TInstance>>>,
    ): InvocableFn<[instance: TInstance], TInstance>;
};
