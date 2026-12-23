/**
 * @module Collection
 */

import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/collection/contracts"`
 */
export type ForEach<TInput, TCollection> = Invocable<
    [item: TInput, index: number, collection: TCollection],
    void
>;

/**
 * IMPORT_PATH: `"eridu-tech/collection/contracts"`
 */
export type AsyncForEach<TInput, TCollection> = Invocable<
    [item: TInput, index: number, collection: TCollection],
    Promisable<void>
>;
