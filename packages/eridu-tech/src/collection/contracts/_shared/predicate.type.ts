import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Synchronous predicate that receives an item, its zero based index, and the collection.
 * It can be a function or an object with an `invoke` method, and returns `true` when the item matches.
 *
 * @template TInput - The item type passed to the predicate.
 * @template TCollection - The collection type passed as the final argument.
 */
export type PredicateFn<TInput, TCollection> = Invocable<
    [item: TInput, index: number, collection: TCollection],
    boolean
>;

/**
 * Type guard predicate that receives an item, its zero based index, and the collection.
 * It narrows the item type to `TOutput` when it returns `true`. Collection methods such as `filter` and `first` use this narrowing.
 *
 * @template TInput - The item type accepted by the predicate.
 * @template TCollection - The collection type passed as the final argument.
 * @template TOutput - The narrowed item type produced when the guard returns `true`.
 */
export type PredicateGuardFn<TInput, TCollection, TOutput extends TInput = TInput> = (
    item: TInput,
    index: number,
    collection: TCollection,
) => item is TOutput;

/**
 * Object form of a type guard predicate. It exposes an `invoke` method that checks the item and narrows its type.
 *
 * @template TInput - The item type accepted by the predicate.
 * @template TCollection - The collection type passed as the final argument.
 * @template TOutput - The narrowed item type produced when the guard returns `true`.
 */
export type PredicateGuardInvocableObject<TInput, TCollection, TOutput extends TInput = TInput> = {
    /**
     * Checks the item and narrows it to `TOutput` when the guard returns `true`.
     */
    invoke(item: TInput, index: number, collection: TCollection): item is TOutput;
};

/**
 * Type guard predicate accepted by collection methods.
 * It can be a plain function or an object with an `invoke` method, and narrows the item to `TOutput` when it returns `true`.
 *
 * @template TInput - The item type accepted by the predicate.
 * @template TCollection - The collection type passed as the final argument.
 * @template TOutput - The narrowed item type produced when the guard returns `true`.
 */
export type PredicateGuardInvocable<TInput, TCollection, TOutput extends TInput = TInput> =
    | PredicateGuardFn<TInput, TCollection, TOutput>
    | PredicateGuardInvocableObject<TInput, TCollection, TOutput>;

/**
 * Predicate accepted by collection methods such as `filter`, `reject`, `first`, and `count`.
 * It can return a boolean or act as a type guard that narrows the item to `TOutput`.
 *
 * @template TInput - The item type accepted by the predicate.
 * @template TCollection - The collection type passed as the final argument.
 * @template TOutput - The item type kept by type guard predicates.
 */
export type PredicateInvocable<TInput, TCollection, TOutput extends TInput = TInput> =
    | PredicateFn<TInput, TCollection>
    | PredicateGuardInvocable<TInput, TCollection, TOutput>;

/**
 * Asynchronous predicate that receives an item, its zero based index, and the collection.
 * It can be a function or an object with an `invoke` method, and returns a boolean or a promise of a boolean.
 *
 * @template TInput - The item type passed to the predicate.
 * @template TCollection - The collection type passed as the final argument.
 */
export type AsyncPredicateInvocable<TInput, TCollection> = Invocable<
    [item: TInput, index: number, collection: TCollection],
    Promisable<boolean>
>;

/**
 * Predicate accepted by async collection methods such as `filter`, `reject`, `firstOr`, and `count`.
 * It can return a promisable boolean or act as a synchronous type guard that narrows the item to `TOutput`.
 *
 * @template TInput - The item type accepted by the predicate.
 * @template TCollection - The collection type passed as the final argument.
 * @template TOutput - The item type kept by type guard predicates.
 */
export type AsyncPredicate<TInput, TCollection, TOutput extends TInput = TInput> =
    | AsyncPredicateInvocable<TInput, TCollection>
    | PredicateGuardInvocable<TInput, TCollection, TOutput>;
