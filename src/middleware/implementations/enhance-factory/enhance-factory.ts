/**
 * @module Middleware
 */

import { use } from "@/middleware/implementations/use-factory/_module.js";

import type {
    Enhance,
    InferMethodNames,
    InferParameters,
    InferReturn,
    Middleware,
    Use,
} from "@/middleware/contracts/_module-exports.js";
import type { InvocableFn, OneOrMore } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export function enhanceFactory(use_: Use): Enhance {
    return <TInstance, TField extends InferMethodNames<TInstance>>(
        obj: TInstance,
        field: TField,
        middlewares: OneOrMore<
            Middleware<
                InferParameters<TInstance[TField]>,
                InferReturn<TInstance[TField]>
            >
        >,
    ): void => {
        const fn = obj[field] as InvocableFn<any, any>;
        if (typeof fn === "undefined") {
            return fn;
        }
        if (typeof fn !== "function") {
            throw new TypeError(
                `Cannot enhance ${String(field)} because it is not a function`,
            );
        }

        const enhancedFn = use_(fn.bind(obj), middlewares);
        Object.defineProperty(enhancedFn, "name", {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
            value: (obj[field] as any).name,
            configurable: true,
        });

        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        obj[field] = enhancedFn as any;
    };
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
