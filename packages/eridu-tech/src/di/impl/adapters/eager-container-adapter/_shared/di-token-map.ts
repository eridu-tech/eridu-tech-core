/**
 * @module DI
 */

import { UnexpectedError } from "@/utilities/impl/core/_module-exports.js";

import type { DiToken } from "@/di/contracts/_module-exports.js";

/**
 * Map keyed by {@link DiToken.contextKey} that preserves the original token
 * alongside its value.
 *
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

    /**
     * Iterates over the stored tokens in insertion order.
     */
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

    /**
     * Sets the value for `token`, replacing any existing value.
     */
    set(token: DiToken, value: TValue): void {
        this.#map.set(token.contextKey, [token, value]);
    }

    /**
     * Sets the value for `token`, throwing when the token is already present.
     */
    addOrFail(token: DiToken, value: TValue): void {
        if (this.has(token)) {
            throw UnexpectedError.create("key already exists", token);
        }
        this.set(token, value);
    }

    /**
     * Returns the value for `token`, or `undefined` when it is absent.
     */
    get(token: DiToken): TValue | undefined {
        const item = this.#map.get(token.contextKey);
        if (item === undefined) {
            return;
        }
        const [_token, value] = item;
        return value;
    }

    /**
     * Returns the value for `token`, throwing when it is absent.
     */
    getOrFail(token: DiToken): TValue {
        if (!this.has(token)) {
            throw UnexpectedError.create("value is not initialized", token);
        }
        return this.get(token) as TValue;
    }

    /**
     * Returns whether `token` is present.
     */
    has(token: DiToken): boolean {
        return this.#map.has(token.contextKey);
    }

    /**
     * Removes `token` from the map.
     */
    remove(token: DiToken): void {
        this.#map.delete(token.contextKey);
    }

    /**
     * Removes all entries.
     */
    clear(): void {
        this.#map.clear();
    }
}
