/**
 * @module ExecutionContext
 */

import type { ContextToken } from "@/execution-context/contracts/_module-exports.js";

/**
 * Yields `[contextKey, [token, value]]` entries for {@link ContextTokenMap}.
 *
 * @internal
 */
export class ToContextTokenEntriesIterable<
    TKey extends ContextToken,
    TValue,
> implements Iterable<[symbol, [TKey, TValue]]> {
    readonly #iterable: Iterable<[TKey, TValue]>;

    constructor(iterable: Iterable<[TKey, TValue]>) {
        this.#iterable = iterable;
    }

    *[Symbol.iterator](): Iterator<[symbol, [TKey, TValue]]> {
        for (const [contextToken, value] of this.#iterable) {
            yield [contextToken.contextKey, [contextToken, value]];
        }
    }
}
