import type { Invocable } from "@/utilities/impl/core/functions/invocable.js";

export type WaitUntil = Invocable<[promise: PromiseLike<unknown>], void>;
