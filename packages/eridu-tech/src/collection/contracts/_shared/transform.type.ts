/**
 * @module Collection
 */

import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/collection/contracts"`
 */
export type Transform<TInput, TOutput> = Invocable<[value: TInput], TOutput>;

/**
 * IMPORT_PATH: `"eridu-tech/collection/contracts"`
 */
export type AsyncTransform<TInput, TOutput> = Invocable<[value: TInput], Promisable<TOutput>>;
