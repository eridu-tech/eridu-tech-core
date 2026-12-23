/**
 * @module Utilities
 */

import type { Class } from "@/utilities/contracts/class.type.js";

/**
 * IMPORT_PATH: `"eridu-tech/utilities"`
 */
export type InferInstance<T> = T extends Class<Array<never>, infer R> ? R : never;
