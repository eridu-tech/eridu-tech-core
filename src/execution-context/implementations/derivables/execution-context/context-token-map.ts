/**
 * @module ExecutionContext
 */

import { ToContextTokenEntriesIterable } from "@/execution-context/implementations/derivables/execution-context/to-context-token-entries-iterable.js";

import type { ContextToken } from "@/execution-context/contracts/_module-exports.js";

/**
 * Map-like store keyed by token identity, preserving each token with its value.
 *
 * @internal
 */
export class ContextTokenMap<TValue> implements Iterable<
    [ContextToken, TValue]
> {
    readonly #map: Map<symbol, [ContextToken, TValue]>;

    constructor(iterable: Iterable<[ContextToken, TValue]> = []) {
        this.#map = new Map(
            new ToContextTokenEntriesIterable<ContextToken, TValue>(iterable),
        );
    }

    *[Symbol.iterator](): Iterator<[ContextToken, TValue]> {
        for (const item of this.#map.values()) {
            yield item;
        }
    }

    keys(): Iterable<ContextToken> {
        const map = this.#map;
        return {
            *[Symbol.iterator](): Iterator<ContextToken> {
                for (const [contextToken] of map.values()) {
                    yield contextToken;
                }
            },
        };
    }

    values(): Iterable<TValue> {
        const map = this.#map;
        return {
            *[Symbol.iterator](): Iterator<TValue> {
                for (const [_contextToken, value] of map.values()) {
                    yield value;
                }
            },
        };
    }

    set(contextToken: ContextToken, value: TValue): void {
        this.#map.set(contextToken.contextKey, [contextToken, value]);
    }

    get(contextToken: ContextToken): TValue | undefined {
        const item = this.#map.get(contextToken.contextKey);
        if (item === undefined) {
            return;
        }
        const [_contextToken, value] = item;
        return value;
    }

    has(contextToken: ContextToken): boolean {
        return this.#map.has(contextToken.contextKey);
    }

    remove(contextToken: ContextToken): void {
        this.#map.delete(contextToken.contextKey);
    }

    clear(): void {
        this.#map.clear();
    }
}
