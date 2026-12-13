/**
 * @module ExecutionContext
 */

import type {
    ContextEntry,
    ContextToken,
} from "@/execution-context/contracts/_module-exports.js";
import type { Option } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class ToContextEntryIterable implements Iterable<ContextEntry> {
    readonly #iterable: Iterable<[ContextToken, Option]>;

    constructor(iterable: Iterable<[ContextToken, Option]>) {
        this.#iterable = iterable;
    }

    *[Symbol.iterator](): Iterator<ContextEntry> {
        for (const [token, option] of this.#iterable) {
            if (option.type === "some") {
                yield [token, option.value];
            }
        }
    }
}
