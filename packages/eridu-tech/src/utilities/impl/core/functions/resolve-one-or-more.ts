import { isIterable } from "@/utilities/impl/core/functions/is-iterable.js";

/**
 * A single item or an iterable of items.
 * Strings are treated as a single item instead of an iterable of characters.
 *
 * @template TItem - The item type.
 */
export type OneOrMore<TItem> = TItem | Iterable<TItem>;

/**
 * A single item or a tuple containing at least one item.
 *
 * @template TItem - The item type.
 */
export type OneOrAtLeastOne<TItem> = TItem | [TItem, ...Array<TItem>];

/**
 * A single item or an array of items.
 *
 * @template TItem - The item type.
 */
export type OneOrArray<TItem> = TItem | Array<TItem>;

/**
 * @internal
 */
export function resolveOneOrMore<TType>(value: OneOrMore<TType>): Array<TType> {
    if (typeof value === "string") {
        return [value];
    }
    if (isIterable(value)) {
        return [...value];
    }
    return [value];
}

/**
 * @internal
 */
export function resolveOneOrMoreStr(name: OneOrMore<string>, joinStr = "/"): string {
    if (typeof name === "string") {
        return name;
    }
    return resolveOneOrMore(name)
        .filter((str) => str.length > 0)
        .join(joinStr);
}
