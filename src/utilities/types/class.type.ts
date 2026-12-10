/**
 * @module Utilities
 */

import type { AnyFunction } from "@/utilities/types/any-function.type.js";
import type { EmptyObj } from "@/utilities/types/empty-obj.type.js";

/**
 * @internal
 */
export type Class<
    TParameters extends Array<any> = Array<any>,
    TInstance = any,
    TStaticMethods extends Record<string | number | symbol, AnyFunction> =
        EmptyObj,
> = TStaticMethods & {
    new (...parameters: TParameters): TInstance;
};
