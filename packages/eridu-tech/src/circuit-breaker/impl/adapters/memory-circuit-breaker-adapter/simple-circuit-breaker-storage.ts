/**
 * @module CircuitBreaker
 */

import type { IDeinitizable } from "@/utilities/contracts/_module-exports.js";

/**
 * @internal
 */
export class SimpleCircuitBreakerStorage<TType> implements IDeinitizable {
    readonly #map: Map<string, TType>;

    constructor(map = new Map<string, TType>()) {
        this.#map = map;
    }

    deInit(): void {
        this.#map.clear();
    }

    upsert(key: string, state: TType): void {
        this.#map.set(key, state);
    }

    find(key: string): TType | null {
        return this.#map.get(key) ?? null;
    }

    remove(key: string): void {
        this.#map.delete(key);
    }

    removeByPrefix(prefix: string): void {
        if (prefix === "") {
            this.#map.clear();
            return;
        }
        for (const key of this.#map.keys()) {
            if (!key.startsWith(prefix)) {
                continue;
            }
            this.#map.delete(key);
        }
    }
}
