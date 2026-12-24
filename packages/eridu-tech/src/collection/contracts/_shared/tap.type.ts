import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

export type Tap<TCollection> = Invocable<[collection: TCollection], void>;

export type AsyncTap<TCollection> = Invocable<[collection: TCollection], Promisable<void>>;
