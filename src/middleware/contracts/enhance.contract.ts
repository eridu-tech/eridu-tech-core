/**
 * @module Middleware
 */

import type { Middleware } from "@/middleware/contracts/use.contract.js";
import type { InvocableFn, OneOrMore } from "@/utilities/_module-exports.js";

/**
 * Method names of `TInstance` whose values are invocable.
 *
 * @typeParam TInstance - Object type to extract method names from
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type InferMethodNames<TInstance> = {
    [TKey in keyof TInstance]: Exclude<
        TInstance[TKey],
        undefined
    > extends InvocableFn<any, any>
        ? TKey
        : never;
}[keyof TInstance];

/**
 * Argument tuple of an invocable.
 *
 * @typeParam TValue - Invocable type to extract parameters from
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type InferParameters<TValue> =
    TValue extends InvocableFn<infer R, any> ? R : never;

/**
 * Return type of an invocable.
 *
 * @typeParam TValue - Invocable type to extract the return type from
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type InferReturn<TValue> =
    TValue extends InvocableFn<Array<any>, infer R> ? R : never;

/**
 * Wraps an object's methods with middleware, in place.
 *
 * Supports object literal, static, instance and prototype methods.
 *
 * @see {@link Use | `Use`} — returns a new wrapped function instead of mutating
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type Enhance = {
    /**
     * Wraps one method; its name is kept and callers are unaffected.
     *
     * @typeParam TInstance - Type of the object
     * @typeParam TField - Method to wrap
     * @param instance - Instance to enhance; mutated in place
     * @param field - Method to wrap
     * @param middlewares - Middleware run in priority order
     * @returns `void`
     */
    <TInstance, TField extends InferMethodNames<TInstance>>(
        instance: TInstance,
        field: TField,
        middlewares: OneOrMore<
            Middleware<
                InferParameters<TInstance[TField]>,
                InferReturn<TInstance[TField]>
            >
        >,
    ): void;

    /**
     * Wraps every method; JS private (`#`) members are skipped.
     *
     * @typeParam TInstance - Type of the object
     * @param instance - Instance to enhance; mutated in place
     * @param middlewares - Middleware run in priority order
     * @returns `void`
     */
    <TInstance>(instance: TInstance, middlewares: OneOrMore<Middleware>): void;
};
