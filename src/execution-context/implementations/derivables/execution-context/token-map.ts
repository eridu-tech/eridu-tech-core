/**
 * @module ExecutionContext
 */

import { ToTokenEntriesIterable } from "@/execution-context/implementations/derivables/execution-context/to-token-entries-iterable.js";

import type {
    ContextEntry,
    ContextToken,
} from "@/execution-context/contracts/_module-exports.js";

/**
 * @internal
 */
export class TokenMap<TKey, TValue> implements Iterable<
    [ContextToken<TKey>, TValue]
> {
    readonly #map: Map<symbol, [ContextToken<TKey>, TValue]>;

    constructor(iterable: Iterable<ContextEntry> = []) {
        this.#map = new Map(new ToTokenEntriesIterable<TKey, TValue>(iterable));
    }

    *[Symbol.iterator](): Iterator<[ContextToken<TKey>, TValue]> {
        for (const item of this.#map.values()) {
            yield item;
        }
    }

    set(token: ContextToken<TKey>, value: TValue): void {
        this.#map.set(token.id, [token, value]);
    }

    get(token: ContextToken<TKey>): TValue | undefined {
        const item = this.#map.get(token.id);
        if (item === undefined) {
            return;
        }
        const [_token, value] = item;
        return value;
    }

    has(token: ContextToken<TKey>): boolean {
        return this.#map.has(token.id);
    }

    remove(token: ContextToken<TKey>): void {
        this.#map.delete(token.id);
    }
}
