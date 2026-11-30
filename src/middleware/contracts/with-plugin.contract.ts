/**
 * @module Middleware
 */

import type { Enhance } from "@/middleware/contracts/enhance.contract.js";
import type {
    InvocableFn,
    IInvocableObject,
    OneOrMore,
} from "@/utilities/_module-exports.js";

/**
 * Arguments passed to every plugin.
 *
 * @typeParam TInstance - Type of the instance being configured
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type PluginArgs<TInstance = unknown> = [
    currentInstance: TInstance,
    enhance: Enhance,
    className: string,
];

/**
 * Function-form plugin, invoked as `(instance, enhance, className) => void`.
 *
 * Suited to simple, stateless configuration. Use {@link IPluginObject} when the
 * plugin needs its own state or dependencies.
 *
 * @typeParam TInstance - Type of the instance being configured
 *
 * @param instance - Instance to configure
 * @param enhance - {@link Enhance} utility for wrapping methods with middleware
 * @param className - Name of the instance's class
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
 * the same copy of the instance, an {@link Enhance} utility and the class name.
 *
 * @typeParam TInstance - Type of the instance being configured
 *
 * @param instance - Instance to configure; it is not modified
 * @param plugins - A single plugin or iterable of plugins
 *
 * @returns A configured copy of `instance`
 *
 * @see {@link Plugin | `Plugin`}
 * @see {@link Enhance | `Enhance`}
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type WithPlugin = <TInstance extends object>(
    instance: TInstance,
    plugins: OneOrMore<Plugin<TInstance>>,
) => TInstance;
