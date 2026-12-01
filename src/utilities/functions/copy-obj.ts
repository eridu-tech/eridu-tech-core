/**
 * @module Utilities
 */

/**
 * Defines `key` on `copy` as a member that forwards to the original instance.
 *
 * Native private (`#`) members are not part of the own property descriptors
 * that get copied, so inherited members and own methods must keep operating on
 * the original instance instead of the copy.
 */
function bindMember(
    instance: object,
    copy: object,
    key: PropertyKey,
    descriptor: PropertyDescriptor,
    enumerable: boolean,
): void {
    if (descriptor.get !== undefined || descriptor.set !== undefined) {
        Object.defineProperty(copy, key, {
            get:
                descriptor.get === undefined
                    ? undefined
                    : () => Reflect.get(instance, key) as unknown,
            set:
                descriptor.set === undefined
                    ? undefined
                    : (newValue: unknown) => {
                          Reflect.set(instance, key, newValue);
                      },
            enumerable,
            configurable: true,
        });
        return;
    }

    const value: unknown = descriptor.value;
    // Non-function data properties are already copied as-is
    if (typeof value !== "function") {
        return;
    }

    const bound = value.bind(instance) as (...args: Array<unknown>) => unknown;
    if (typeof key === "string") {
        Object.defineProperty(bound, "name", {
            value: key,
            configurable: true,
        });
    }
    Object.defineProperty(copy, key, {
        ...descriptor,
        value: bound,
        enumerable,
        configurable: true,
    });
}

/**
 * Rebinds the own members of `instance` on `copy`.
 */
function bindOwnMembers(instance: object, copy: object): void {
    for (const key of Reflect.ownKeys(instance)) {
        const descriptor = Object.getOwnPropertyDescriptor(instance, key);
        if (descriptor === undefined) {
            continue;
        }
        bindMember(
            instance,
            copy,
            key,
            descriptor,
            descriptor.enumerable ?? false,
        );
    }
}

/**
 * Rebinds the members inherited from `proto` and its ancestors on `copy`.
 *
 * `Function.prototype` is excluded: its members are inherited by the copy through
 * the prototype chain already, and rebinding them would expose them as own members
 * of a copied class, including the non-writable `Symbol.hasInstance`.
 */
function bindInheritedMembers(
    instance: object,
    copy: object,
    proto: object,
): void {
    let current: object | null = proto;
    while (
        current !== null &&
        current !== Object.prototype &&
        current !== Function.prototype
    ) {
        for (const key of Reflect.ownKeys(current)) {
            const descriptor = Object.getOwnPropertyDescriptor(current, key);
            if (
                descriptor === undefined ||
                key === "constructor" ||
                Object.hasOwn(copy, key)
            ) {
                continue;
            }
            bindMember(instance, copy, key, descriptor, false);
        }
        current = Object.getPrototypeOf(current) as object | null;
    }
}

/**
 * Creates a shallow copy of `instance` that keeps its prototype.
 *
 * Members inherited from the prototype, as well as own methods and accessors,
 * are forwarded to the original `instance`, so native private (`#`) members
 * stay accessible on the copy.
 *
 * @internal
 */
export function copyObj<TInstance>(instance: TInstance): TInstance {
    const proto = Object.getPrototypeOf(instance) as object | null;
    const copy = Object.create(
        proto,
        Object.getOwnPropertyDescriptors(instance),
    ) as TInstance;
    if (proto === null || proto === Object.prototype) {
        return copy;
    }

    const source = instance as unknown as object;
    const target = copy as unknown as object;
    bindOwnMembers(source, target);
    bindInheritedMembers(source, target, proto);
    return copy;
}
