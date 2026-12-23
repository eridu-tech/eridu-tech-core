/**
 * @module Collection
 */

import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/collection/contracts"`
 */
export type Modifier<TInput, TOutput> = Invocable<[collection: TInput], TOutput>;

/**
 * IMPORT_PATH: `"eridu-tech/collection/contracts"`
 */
export type AsyncModifier<TInput, TOutput> = Invocable<[collection: TInput], Promisable<TOutput>>;
