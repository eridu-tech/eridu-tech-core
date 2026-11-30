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
 * Wraps a method on an object with one or more middleware, in place.
 *
 * `obj[field]` is replaced by a version that runs the middleware chain before the
 * original method, so callers keep invoking the method as before. Works with object
 * literal, static, instance and prototype methods.
 *
 * @typeParam TInstance - Type of the object containing the method
 * @typeParam TField - Name of the method to wrap
 *
 * @param obj - Object whose method is enhanced
 * @param field - Method to wrap with middleware
 * @param middlewares - One or more middleware, executed in priority order
 *
 * @returns `void` — `obj[field]` is replaced directly
 *
 * @see {@link Use | `Use`} — returns a new wrapped function instead of mutating
 *
 * IMPORT_PATH: `eridu-tech/middleware/contracts`
 * @group Contracts
 */
export type Enhance = <TInstance, TField extends InferMethodNames<TInstance>>(
    obj: TInstance,
    field: TField,
    middlewares: OneOrMore<
        Middleware<
            InferParameters<TInstance[TField]>,
            InferReturn<TInstance[TField]>
        >
    >,
) => void;
