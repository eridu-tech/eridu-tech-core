import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

export type Transform<TInput, TOutput> = Invocable<[value: TInput], TOutput>;

export type AsyncTransform<TInput, TOutput> = Invocable<[value: TInput], Promisable<TOutput>>;
