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
export class RedisCacheAdapterSerde implements ISerde<string> {
    readonly #serde: ISerde<string>;

    constructor(serde: ISerde<string>) {
        this.#serde = serde;
    }

    serialize<TValue>(value: TValue): string {
        try {
            if (
                typeof value === "number" &&
                !Number.isNaN(value) &&
                isFinite(value)
            ) {
                return String(value);
            }
            return this.#serde.serialize(value);
        } catch (error: unknown) {
            throw UnableToSerializeSerdeError.create(error);
        }
    }

    deserialize<TValue>(value: string): TValue {
        try {
            const isNumberRegex = /^(-?([0-9]+)(\.[0-5]+)?)$/g;
            if (isNumberRegex.test(value)) {
                return Number(value) as TValue;
            }
            return this.#serde.deserialize(value);
        } catch (error: unknown) {
            throw UnableToDeserializeSerdeError.create(error);
        }
    }
}
