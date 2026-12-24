import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

export type PredicateFn<TInput, TCollection> = Invocable<
    [item: TInput, index: number, collection: TCollection],
    boolean
>;

export type PredicateGuardFn<TInput, TCollection, TOutput extends TInput = TInput> = (
    item: TInput,
    index: number,
    collection: TCollection,
) => item is TOutput;

export type PredicateGuardInvocableObject<TInput, TCollection, TOutput extends TInput = TInput> = {
    invoke(item: TInput, index: number, collection: TCollection): item is TOutput;
};

export type PredicateGuardInvocable<TInput, TCollection, TOutput extends TInput = TInput> =
    | PredicateGuardFn<TInput, TCollection, TOutput>
    | PredicateGuardInvocableObject<TInput, TCollection, TOutput>;

export type PredicateInvocable<TInput, TCollection, TOutput extends TInput = TInput> =
    | PredicateFn<TInput, TCollection>
    | PredicateGuardInvocable<TInput, TCollection, TOutput>;

export type AsyncPredicateInvocable<TInput, TCollection> = Invocable<
    [item: TInput, index: number, collection: TCollection],
    Promisable<boolean>
>;

export type AsyncPredicate<TInput, TCollection, TOutput extends TInput = TInput> =
    | AsyncPredicateInvocable<TInput, TCollection>
    | PredicateGuardInvocable<TInput, TCollection, TOutput>;
