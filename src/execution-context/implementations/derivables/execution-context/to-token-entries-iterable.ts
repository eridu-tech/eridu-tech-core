/**
 * @module ExecutionContext
 */

import type { ContextToken } from "@/execution-context/contracts/_module-exports.js";

/**
 * @internal
 */
export class ToTokenEntriesIterable<
    TKey extends ContextToken,
    TValue,
> implements Iterable<[symbol, [TKey, TValue]]> {
    readonly #iterable: Iterable<[TKey, TValue]>;

    constructor(iterable: Iterable<[TKey, TValue]>) {
        this.#iterable = iterable;
    }

    *[Symbol.iterator](): Iterator<[symbol, [TKey, TValue]]> {
        for (const [token, value] of this.#iterable) {
            yield [token.id, [token, value]];
        }
    }
}
