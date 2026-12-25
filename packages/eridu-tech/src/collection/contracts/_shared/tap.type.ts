import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Callback used by collection `tap` methods. It receives a collection and its return value is ignored.
 *
 * @template TCollection - The collection type passed to the callback.
 */
export type Tap<TCollection> = Invocable<[collection: TCollection], void>;

/**
 * Async callback that receives an async collection and may return a promise of `void`.
 * The returned promise is awaited before iteration continues.
 *
 * @template TCollection - The collection type passed to the callback.
 */
export type AsyncTap<TCollection> = Invocable<[collection: TCollection], Promisable<void>>;
