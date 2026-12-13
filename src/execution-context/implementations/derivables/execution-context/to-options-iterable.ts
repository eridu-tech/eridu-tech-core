/**
 * @module ExecutionContext
 */

import { optionSome } from "@/utilities/_module-exports.js";

import type {
    ContextEntry,
    ContextToken,
} from "@/execution-context/contracts/_module-exports.js";
import type { Option } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class ToOptionsIterable implements Iterable<[ContextToken, Option]> {
    readonly #iterable: Iterable<ContextEntry>;

    constructor(iterable: Iterable<ContextEntry>) {
        this.#iterable = iterable;
    }

    *[Symbol.iterator](): Iterator<[ContextToken, Option]> {
        for (const [token, value] of this.#iterable) {
            yield [token, optionSome(value)];
        }
    }
}
