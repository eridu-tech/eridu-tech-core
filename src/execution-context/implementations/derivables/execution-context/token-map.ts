/**
 * @module ExecutionContext
 */

import { ToTokenEntriesIterable } from "@/execution-context/implementations/derivables/execution-context/to-token-entries-iterable.js";

import type { ContextToken } from "@/execution-context/contracts/_module-exports.js";

/**
 * @internal
 */
export class TokenMap<TKey extends ContextToken, TValue> implements Iterable<
    [TKey, TValue]
> {
    readonly #map: Map<symbol, [TKey, TValue]>;

    constructor(iterable: Iterable<[TKey, TValue]> = []) {
        this.#map = new Map(new ToTokenEntriesIterable<TKey, TValue>(iterable));
    }

    *[Symbol.iterator](): Iterator<[TKey, TValue]> {
        for (const item of this.#map.values()) {
            yield item;
        }
    }

    keys(): Iterable<TKey> {
        const map = this.#map;
        return {
            *[Symbol.iterator](): Iterator<TKey> {
                for (const [token] of map.values()) {
                    yield token;
                }
            },
        };
    }

    values(): Iterable<TValue> {
        const map = this.#map;
        return {
            *[Symbol.iterator](): Iterator<TValue> {
                for (const [_token, value] of map.values()) {
                    yield value;
                }
            },
        };
    }

    set(token: TKey, value: TValue): void {
        this.#map.set(token.id, [token, value]);
    }

    get(token: TKey): TValue | undefined {
        const item = this.#map.get(token.id);
        if (item === undefined) {
            return;
        }
        const [_token, value] = item;
        return value;
    }

    has(token: TKey): boolean {
        return this.#map.has(token.id);
    }

    remove(token: TKey): void {
        this.#map.delete(token.id);
    }

    clear(): void {
        this.#map.clear();
    }
}
