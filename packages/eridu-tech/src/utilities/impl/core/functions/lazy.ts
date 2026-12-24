import { isInvocable, resolveInvocable } from "@/utilities/impl/core/functions/invocable.js";
import type { Invocable } from "@/utilities/impl/core/functions/invocable.js";
import type { Promisable } from "@/utilities/contracts/promisable.type.js";

export type Lazy<TValue> = Invocable<[], TValue>;

export type Lazyable<TValue> = TValue | Lazy<TValue>;

export type AsyncLazy<TValue> = Invocable<[], Promisable<TValue>>;

export type AsyncLazyable<TValue> = TValue | AsyncLazy<TValue>;

/**
 * @internal
 */
export function isLazy<TValue>(lazyable: Lazyable<TValue>): lazyable is Lazy<TValue> {
    return isInvocable(lazyable);
}

/**
 * @internal
 */
export function isPromiseLike<TValue>(value: unknown): value is PromiseLike<TValue> {
    return (
        typeof value === "object" &&
        value !== null &&
        "then" in value &&
        typeof value.then === "function"
    );
}
/**
 * @internal
 */
export function isAsyncLazy<TValue>(
    lazyable: AsyncLazyable<TValue>,
): lazyable is AsyncLazy<TValue> {
    return isInvocable(lazyable);
}

/**
 * @internal
 */
export function resolveLazyable<TValue>(lazyable: Lazyable<TValue>): TValue {
    if (isLazy(lazyable)) {
        return resolveInvocable(lazyable)();
    }
    return lazyable;
}

/**
 * @internal
 */
export async function resolveAsyncLazyable<TValue>(
    lazyable: AsyncLazyable<TValue>,
): Promise<TValue> {
    if (isAsyncLazy(lazyable)) {
        return await resolveInvocable(lazyable)();
    }
    return lazyable;
}
