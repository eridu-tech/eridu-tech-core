/**
 * @module Utilities
 */

import { isClass } from "@/utilities/functions/is-class.js";

/**
 * Only a class prototype can declare native private (`#`) members, so only the
 * members of a class prototype may need to keep operating on the original
 * instance.
 */
function isClassPrototype(proto: object | null): proto is object {
    return proto !== null && isClass(proto.constructor);
}

/**
 * Declares `key` on the copy as a function that resolves the member on
 * `instance` and invokes it with `instance` as receiver.
 *
 * The lookup happens on every call, so a member replaced on `instance` after
 * copying is honoured, and `Function.prototype.bind` on the copy cannot strip
 * the original receiver that native private (`#`) members rely on.
 */
function forwardMethod(
    instance: object,
    key: PropertyKey,
    name: string,
): (...args: Array<unknown>) => unknown {
    const forwarded = (...args: Array<unknown>): unknown => {
        const member = Reflect.get(instance, key, instance) as unknown;
        if (typeof member !== "function") {
            throw new TypeError(
                `Cannot invoke ${String(key)} because it is not a function`,
            );
        }
        return Reflect.apply(member, instance, args);
    };
    Object.defineProperty(forwarded, "name", {
        value: name,
        configurable: true,
    });
    return forwarded;
}

/**
 * Declares `key` on the copy as an accessor that reads from and writes to
 * `instance` with `instance` as receiver.
 */
function forwardAccessor(
    instance: object,
    key: PropertyKey,
    descriptor: PropertyDescriptor,
): PropertyDescriptor {
    const forwarded: PropertyDescriptor = {
        configurable: true,
        enumerable: descriptor.enumerable ?? false,
    };
    if (descriptor.get !== undefined) {
        forwarded.get = () => Reflect.get(instance, key, instance) as unknown;
    }
    if (descriptor.set !== undefined) {
        forwarded.set = (value: unknown) => {
            Reflect.set(instance, key, value, instance);
        };
    }
    return forwarded;
}

/**
 * Builds the forwarding descriptor for a member of the class prototype, or
 * `null` when the member is a non-function value that needs no forwarding.
 */
function createForwardedDescriptor(
    instance: object,
    key: PropertyKey,
    descriptor: PropertyDescriptor,
): PropertyDescriptor | null {
    if (descriptor.get !== undefined || descriptor.set !== undefined) {
        return forwardAccessor(instance, key, descriptor);
    }
    const value: unknown = descriptor.value;
    if (typeof value !== "function") {
        return null;
    }
    return {
        configurable: true,
        enumerable: descriptor.enumerable ?? false,
        value: forwardMethod(instance, key, value.name),
        writable: true,
    };
}

/**
 * Forwards a direct member of the class prototype onto the copy, unless the
 * copy already declares the member itself.
 */
function forwardMember(
    instance: object,
    copy: object,
    proto: object,
    key: PropertyKey,
): void {
    if (key === "constructor" || Object.hasOwn(copy, key)) {
        return;
    }
    const descriptor = Object.getOwnPropertyDescriptor(proto, key);
    if (descriptor === undefined) {
        return;
    }
    const forwarded = createForwardedDescriptor(instance, key, descriptor);
    if (forwarded !== null) {
        Object.defineProperty(copy, key, forwarded);
    }
}

/**
 * Creates a shallow copy of `instance` that keeps its prototype, so `instanceof`
 * still holds for class instances.
 *
 * Own properties are copied by value. The direct members of the class prototype
 * — methods and accessors — are re-declared on the copy as forwarders that always
 * invoke the original `instance` as receiver, which keeps native private (`#`)
 * members working and honours members replaced on `instance` after copying.
 * Members inherited from base classes are not copied and stay reachable through
 * the prototype chain, and JS private members are never visible to reflection,
 * hence never copied.
 *
 * @internal
 */
export function copyObj<TInstance extends object>(
    instance: TInstance,
): TInstance {
    const proto = Reflect.getPrototypeOf(instance);
    const copy = Object.create(
        proto,
        Object.getOwnPropertyDescriptors(instance),
    ) as TInstance;
    if (!isClassPrototype(proto)) {
        return copy;
    }
    for (const key of Reflect.ownKeys(proto)) {
        forwardMember(instance, copy, proto, key);
    }
    return copy;
}
