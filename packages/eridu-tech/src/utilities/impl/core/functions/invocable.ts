import { getConstructorName } from "@/utilities/impl/core/functions/get-constructor-name.js";
import { isClass } from "@/utilities/impl/core/functions/is-class.js";
import { isNullable } from "@/utilities/impl/core/functions/is-nullable.js";

/**
 * A function that accepts the specified arguments and returns a result.
 *
 * @template TArgs - The argument tuple accepted by the function.
 * @template TReturn - The value returned by the function.
 */
export type InvocableFn<TArgs extends Array<unknown> = Array<unknown>, TReturn = unknown> = (
    ...args: TArgs
) => TReturn;

/**
 * An object that exposes an `invoke` method accepting the specified arguments.
 *
 * @template TArgs - The argument tuple accepted by the method.
 * @template TReturn - The value returned by the method.
 */
export type IInvocableObject<TArgs extends Array<unknown> = Array<unknown>, TReturn = unknown> = {
    /**
     * Calls the underlying operation with the given arguments and returns its result.
     */
    invoke(...args: TArgs): TReturn;
};

/**
 * A function or an object with an `invoke` method.
 * Helpers such as `callInvocable` and `resolveInvocable` accept both shapes.
 *
 * @template TArgs - The argument tuple accepted by the callable.
 * @template TReturn - The value returned by the callable.
 */
export type Invocable<TArgs extends Array<unknown> = Array<unknown>, TReturn = unknown> =
    | InvocableFn<TArgs, TReturn>
    | IInvocableObject<TArgs, TReturn>;

/**
 * @internal
 */
export function isInvocableObject<TValue, TParameters extends Array<unknown>, TReturn>(
    invocable: TValue | Invocable<TParameters, TReturn>,
): invocable is IInvocableObject<TParameters, TReturn> {
    const invocable_ = invocable as Record<string, unknown>;
    return !isNullable(invocable) && typeof invocable_["invoke"] === "function";
}

/**
 * @internal
 */
export function isInvocableFn<TValue, TParameters extends Array<unknown>, TReturn>(
    invocable: TValue | Invocable<TParameters, TReturn>,
): invocable is InvocableFn<TParameters, TReturn> {
    return typeof invocable === "function";
}

/**
 * @internal
 */
export function isInvocable<TValue, TParameters extends Array<unknown>, TReturn>(
    invocable: TValue | Invocable<TParameters, TReturn>,
): invocable is Invocable<TParameters, TReturn> {
    return (isInvocableObject(invocable) || isInvocableFn(invocable)) && !isClass(invocable);
}

/**
 * @internal
 */
export function resolveInvocable<TParameters extends Array<unknown>, TReturn>(
    invocable: Invocable<TParameters, TReturn>,
): InvocableFn<TParameters, TReturn> {
    if (isInvocableObject(invocable)) {
        return (...args) => invocable.invoke(...args);
    }
    return (...args) => invocable(...args);
}

/**
 * @internal
 */
export function callInvocable<TParameters extends Array<unknown>, TReturn>(
    invocable: Invocable<TParameters, TReturn>,
    ...args: TParameters
): TReturn {
    if (isInvocableObject(invocable)) {
        return invocable.invoke(...args);
    }
    return invocable(...args);
}

/**
 * @internal
 */
export function getInvocableName<TParameters extends Array<unknown>, TReturn>(
    invocable: Invocable<TParameters, TReturn>,
): string {
    if (isInvocableFn(invocable)) {
        return invocable.name;
    }
    return getConstructorName(invocable);
}
