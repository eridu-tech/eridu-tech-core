/**
 * @module Middleware
 */

import { use } from "@/middleware/impl/core/use-factory/_module.js";
import { keysOf } from "@/utilities/impl/core/_module-exports.js";

import type {
    Enhance,
    InferMethodNames,
    InferParameters,
    InferReturn,
    Middleware,
    Use,
} from "@/middleware/contracts/_module-exports.js";
import type { InvocableFn, OneOrMore } from "@/utilities/impl/core/_module-exports.js";

/**
 * @internal
 */
export function enhanceFactory(use_: Use): Enhance {
    function internalEnhance(
        instance: Partial<Record<string | number | symbol, unknown>>,
        field: string | number | symbol,
        middlewares: OneOrMore<Middleware>,
    ): void {
        const fn = instance[field];
        if (typeof fn === "undefined") {
            return;
        }
        if (typeof fn !== "function") {
            throw new TypeError(`Cannot enhance ${String(field)} because it is not a function`);
        }

        const enhancedFn = use_((fn as InvocableFn).bind(instance), middlewares);
        Object.defineProperty(enhancedFn, "name", {
            value: fn.name,
            configurable: true,
        });

        instance[field] = enhancedFn;
    }

    function enhance<TInstance, TField extends InferMethodNames<TInstance>>(
        instance: TInstance,
        field: TField,
        middlewares: OneOrMore<
            Middleware<InferParameters<TInstance[TField]>, InferReturn<TInstance[TField]>>
        >,
    ): void;
    function enhance<TInstance>(instance: TInstance, middlewares: OneOrMore<Middleware>): void;
    function enhance(
        instance: Partial<Record<string | number | symbol, unknown>>,
        fieldOrMiddleware: string | number | symbol | OneOrMore<Middleware>,
        middlewares?: OneOrMore<Middleware>,
    ): void {
        if (middlewares !== undefined) {
            internalEnhance(instance, fieldOrMiddleware as string | number | symbol, middlewares);
            return;
        }
        for (const field of keysOf(instance, true)) {
            if (typeof instance[field] !== "function") {
                continue;
            }
            internalEnhance(instance, field, fieldOrMiddleware as OneOrMore<Middleware>);
        }
    }

    return enhance;
}

/**
 * Default {@link Enhance} implementation, built on {@link use}.
 *
 * Replaces `obj[field]` with a middleware-wrapped version bound to `obj`, keeping the
 * original method name. Does nothing when the field is `undefined` and throws a
 * `TypeError` when it is not a function.
 *
 * IMPORT_PATH: `eridu-tech/middleware`
 * @group Implementations
 */
export const enhance = enhanceFactory(use);
