import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Compares two items and returns a negative number when `itemA` sorts before `itemB`, a positive number when it sorts after, or `0` when they are equal.
 * It can be a function or an object with an `invoke` method. Collection `sort` methods use it to order items.
 *
 * @template TItem - The item type being compared.
 */
export type Comparator<TItem> = Invocable<[itemA: TItem, itemB: TItem], number>;
