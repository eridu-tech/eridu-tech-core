/**
 * @module Cache
 */

import {
    UnableToDeserializeSerdeError,
    UnableToSerializeSerdeError,
} from "@/serde/contracts/_module-exports.js";

import type { ISerde } from "@/serde/contracts/_module-exports.js";

/**
 * Adapts a string serde for MongoDB cache storage: finite numbers are stored
 * as numbers, and all other values are delegated to the wrapped serde.
 *
 * @internal
 */
export class MongodbCacheAdapterSerde implements ISerde<string | number> {
    readonly #serde: ISerde<string>;

    constructor(serde: ISerde<string>) {
        this.#serde = serde;
    }

    serialize<TValue>(value: TValue): string | number {
        try {
            if (
                typeof value === "number" &&
                !Number.isNaN(value) &&
                Number.isFinite(value)
            ) {
                return value;
            }
            return this.#serde.serialize(value);
        } catch (error: unknown) {
            throw UnableToSerializeSerdeError.create(error);
        }
    }

    deserialize<TValue>(value: string | number): TValue {
        try {
            if (typeof value === "number") {
                return value as TValue;
            }
            return this.#serde.deserialize(value);
        } catch (error: unknown) {
            throw UnableToDeserializeSerdeError.create(error);
        }
    }
}
