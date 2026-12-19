/**
 * @module DI
 */

import { UnexpectedError } from "@/utilities/_module-exports.js";

import type { DiToken } from "@/di/contracts/_module-exports.js";

/**
 * @internal
 */
export class DiTokenMap<TKey extends DiToken, TValue> implements Iterable<
    [TKey, TValue]
> {
    readonly #map: Map<symbol, [TKey, TValue]>;

    constructor(iterable: Iterable<[TKey, TValue]> = []) {
        this.#map = new Map();
        for (const [token, value] of iterable) {
            this.#map.set(token.contextKey, [token, value]);
        }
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

    set(token: TKey, value: TValue): void {
        this.#map.set(token.contextKey, [token, value]);
    }

    addOrFail(token: TKey, value: TValue): void {
        if (this.has(token)) {
            throw UnexpectedError.create("key already exists", token);
        }
        this.set(token, value);
    }

    get(token: TKey): TValue | undefined {
        const item = this.#map.get(token.contextKey);
        if (item === undefined) {
            return;
        }
        const [_token, value] = item;
        return value;
    }

    getOrFail(token: TKey): TValue {
        if (!this.has(token)) {
            throw UnexpectedError.create("value is not initialized", token);
        }
        return this.get(token) as TValue;
    }

    has(token: TKey): boolean {
        return this.#map.has(token.contextKey);
    }

    remove(token: TKey): void {
        this.#map.delete(token.contextKey);
    }

    clear(): void {
        this.#map.clear();
    }
}
