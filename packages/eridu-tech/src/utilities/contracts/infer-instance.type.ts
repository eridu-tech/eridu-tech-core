import type { Class } from "@/utilities/contracts/class.type.js";

export type InferInstance<T> = T extends Class<Array<never>, infer R> ? R : never;
