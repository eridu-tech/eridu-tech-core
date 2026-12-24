import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

export type ForEach<TInput, TCollection> = Invocable<
    [item: TInput, index: number, collection: TCollection],
    void
>;

export type AsyncForEach<TInput, TCollection> = Invocable<
    [item: TInput, index: number, collection: TCollection],
    Promisable<void>
>;
