/**
 * @module Utilities
 */

/**
 * @internal
 */
function isAccessor(obj: object, key: PropertyKey): boolean {
    const descriptor = Object.getOwnPropertyDescriptor(obj, key);
    return descriptor?.get !== undefined || descriptor?.set !== undefined;
}

/**
 * Collects the keys of every field reachable from `obj`.
 *
 * Walks `obj` and its prototype chain, so own and inherited fields are both included,
 * and reports string, numeric and symbol keys. Methods, non-function members and —
 * unless `excludeAccessors` is set — accessors are all reported. Only `constructor` is
 * skipped, and JS private (`#`) members are never visible to reflection. The walk stops
 * before `Object.prototype` and `Function.prototype`, so builtins such as `apply`,
 * `call`, `bind` and `toString` are never reported.
 *
 * Pass a class to collect its static fields, or an instance to collect its instance
 * fields. A field defined on both the instance and its prototype is reported once,
 * based on the definition closest to `obj`.
 *
 * @param obj - Object, class instance or class to inspect
 * @param excludeAccessors - Omit getters and setters when `true`
 *
 * @returns Property keys of the fields, in discovery order
 *
 * IMPORT_PATH: `"eridu-tech/utilities"`
 * @group Utilities
 */
export function keysOf(
    obj: object,
    excludeAccessors = false,
): Array<PropertyKey> {
    const keys = new Set<PropertyKey>();
    const visited = new Set<PropertyKey>();
    let current: object | null = obj;
    while (
        current !== null &&
        current !== Object.prototype &&
        current !== Function.prototype
    ) {
        for (const key of Reflect.ownKeys(current)) {
            if (key === "constructor" || visited.has(key)) {
                continue;
            }
            visited.add(key);
            if (excludeAccessors && isAccessor(current, key)) {
                continue;
            }
            keys.add(key);
        }
        current = Object.getPrototypeOf(current) as object | null;
    }
    return [...keys];
}
