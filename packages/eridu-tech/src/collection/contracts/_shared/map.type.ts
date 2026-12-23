/**
 * @module Collection
 */

import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/collection/contracts"`
 */
export type Map<TInput, TCollection, TOutput> = Invocable<
    [item: TInput, index: number, collection: TCollection],
    TOutput
>;

/**
 * IMPORT_PATH: `"eridu-tech/collection/contracts"`
 */
export type AsyncMap<TInput, TCollection, TOutput> = Invocable<
    [item: TInput, index: number, collection: TCollection],
    Promisable<TOutput>
>;
