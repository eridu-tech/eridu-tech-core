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
 * Creates a function that invokes a member of `instance`.
 *
 * `method` is the member observed when the copy was made. An own member the
 * instance declares later wins, so spies and overrides installed after copying
 * still reach the copy, while the member captured at copy time keeps working
 * once that own member is removed again. The receiver is always the original
 * `instance`, so native private (`#`) members keep working and
 * `Function.prototype.bind` on the copy cannot strip that receiver.
 */
function forwardMethod(
    instance: object,
    key: PropertyKey,
    method: (...args: Array<unknown>) => unknown,
): (...args: Array<unknown>) => unknown {
    const forwarded = (...args: Array<unknown>): unknown => {
        const own: unknown = Object.getOwnPropertyDescriptor(
            instance,
            key,
        )?.value;
        if (typeof own === "function") {
            return Reflect.apply(own, instance, args);
        }
        return Reflect.apply(method, instance, args);
    };
    Object.defineProperty(forwarded, "name", {
        value: method.name,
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
        value: forwardMethod(
            instance,
            key,
            value as (...args: Array<unknown>) => unknown,
        ),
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
 * copies one own member of `instance` onto the copy. Methods and accessors are
 * forwarded to the original instance when `shouldForward` is set, because own
 * members such as spies or redefined methods may rely on native private (`#`)
 * state that the copy never receives.
 */
function copyOwnMember(
    instance: object,
    copy: object,
    key: PropertyKey,
    shouldForward: boolean,
): void {
    const descriptor = Object.getOwnPropertyDescriptor(instance, key);
    if (descriptor === undefined) {
        return;
    }
    const forwarded = shouldForward
        ? createForwardedDescriptor(instance, key, descriptor)
        : null;
    Object.defineProperty(copy, key, forwarded ?? descriptor);
}

/**
 * Creates a shallow copy of `instance` that keeps its prototype, so `instanceof`
 * still holds for class instances.
 *
 * Own properties are copied by value. For class instances, the own methods and
 * accessors as well as the direct members of the class prototype are re-declared
 * on the copy as forwarders that invoke the member captured at copy time with
 * the original `instance` as receiver, which keeps native private (`#`) members
 * working. Members inherited from base classes are not copied and stay reachable
 * through the prototype chain, and JS private members are never visible to
 * reflection, hence never copied.
 *
 * @internal
 */
export function copyObj<TInstance extends object>(
    instance: TInstance,
): TInstance {
    const proto = Reflect.getPrototypeOf(instance);
    const forwardingProto = isClassPrototype(proto) ? proto : null;
    const copy = Object.create(proto) as TInstance;
    for (const key of Reflect.ownKeys(instance)) {
        copyOwnMember(instance, copy, key, forwardingProto !== null);
    }
    if (forwardingProto === null) {
        return copy;
    }
    for (const key of Reflect.ownKeys(forwardingProto)) {
        forwardMember(instance, copy, forwardingProto, key);
    }
    return copy;
}
