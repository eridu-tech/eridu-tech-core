/**
 * @module Collection
 */

import { isIterable } from "@/utilities/impl/core/_module-exports.js";

import type { Collapse, ICollection } from "@/collection/contracts/_module-exports.js";

/**
 * @internal
 */
export class CollapseIterable<TInput> implements Iterable<Collapse<TInput>> {
    #collection: ICollection<TInput>;

    constructor(collection: ICollection<TInput>) {
        this.#collection = collection;
    }

    *[Symbol.iterator](): Iterator<Collapse<TInput>> {
        for (const item of this.#collection) {
            if (isIterable<TInput>(item)) {
                // oxlint-disable-next-line @typescript-eslint/no-explicit-any
                yield* item as any;
            } else {
                yield item as Collapse<TInput>;
            }
        }
    }
}
