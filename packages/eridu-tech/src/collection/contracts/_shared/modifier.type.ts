import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

export type Modifier<TInput, TOutput> = Invocable<[collection: TInput], TOutput>;

export type AsyncModifier<TInput, TOutput> = Invocable<[collection: TInput], Promisable<TOutput>>;
