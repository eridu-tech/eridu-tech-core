import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

export type Comparator<TItem> = Invocable<[itemA: TItem, itemB: TItem], number>;
