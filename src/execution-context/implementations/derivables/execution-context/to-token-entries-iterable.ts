/**
 * @module ExecutionContext
 */

import type {
    ContextEntry,
    ContextToken,
} from "@/execution-context/contracts/_module-exports.js";

/**
 * @internal
 */
export class ToTokenEntriesIterable<TKey, TValue> implements Iterable<
    [symbol, [ContextToken<TKey>, TValue]]
> {
    readonly #iterable: Iterable<ContextEntry>;

    constructor(iterable: Iterable<ContextEntry>) {
        this.#iterable = iterable;
    }

    *[Symbol.iterator](): Iterator<[symbol, [ContextToken<TKey>, TValue]]> {
        for (const [token, value] of this.#iterable) {
            yield [token.id, [token as ContextToken<TKey>, value as TValue]];
        }
    }
}
