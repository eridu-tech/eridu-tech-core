/**
 * @module DI
 */

import { UnexpectedError } from "@/utilities/_module-exports.js";

import type { DiToken } from "@/di/contracts/_module-exports.js";

/**
 * @internal
 */
export class DiTokenMap<TValue> implements Iterable<[DiToken, TValue]> {
    readonly #map: Map<symbol, [DiToken, TValue]>;

    constructor(iterable: Iterable<[DiToken, TValue]> = []) {
        this.#map = new Map();
        for (const [token, value] of iterable) {
            this.#map.set(token.contextKey, [token, value]);
        }
    }

    *[Symbol.iterator](): Iterator<[DiToken, TValue]> {
        for (const item of this.#map.values()) {
            yield item;
        }
    }

    keys(): Iterable<DiToken> {
        const map = this.#map;
        return {
            *[Symbol.iterator](): Iterator<DiToken> {
                for (const [token] of map.values()) {
                    yield token;
                }
            },
        };
    }

    set(token: DiToken, value: TValue): void {
        this.#map.set(token.contextKey, [token, value]);
    }

    addOrFail(token: DiToken, value: TValue): void {
        if (this.has(token)) {
            throw UnexpectedError.create("key already exists", token);
        }
        this.set(token, value);
    }

    get(token: DiToken): TValue | undefined {
        const item = this.#map.get(token.contextKey);
        if (item === undefined) {
            return;
        }
        const [_token, value] = item;
        return value;
    }

    getOrFail(token: DiToken): TValue {
        if (!this.has(token)) {
            throw UnexpectedError.create("value is not initialized", token);
        }
        return this.get(token) as TValue;
    }

    has(token: DiToken): boolean {
        return this.#map.has(token.contextKey);
    }

    remove(token: DiToken): void {
        this.#map.delete(token.contextKey);
    }

    clear(): void {
        this.#map.clear();
    }
}
