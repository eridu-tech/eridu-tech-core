import type { Class } from "@/utilities/contracts/class.type.js";

/**
 * Extracts the instance type of a class type.
 * Resolves to `never` when `T` is not a class type.
 *
 * @template T - The class type to inspect.
 */
export type InferInstance<T> = T extends Class<Array<never>, infer R> ? R : never;
