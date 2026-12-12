/**
 * @module Serde
 */

import {
    UnableToDeserializeSerdeError,
    UnableToSerializeSerdeError,
} from "@/serde/contracts/_module-exports.js";

import type { ISerde } from "@/serde/contracts/_module-exports.js";

/**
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
