/**
 * @module Serde
 */
// oxlint-disable-next-line @typescript-eslint/no-unused-vars
import { UnableToSerializeSerdeError } from "@/serde/contracts/serde.errors.js";

/**
 * Converts runtime values into a serialized representation.
 *
 * @typeParam TSerializedValue - The serialized output format.
 *
 * IMPORT_PATH: `"eridu-tech/serde/contracts"`
 * @group Contracts
 */
export type ISerializer<TSerializedValue = unknown> = {
    /**
     * Serializes a value.
     *
     * @typeParam TValue - The value type being serialized.
     * @param value - The value to serialize.
     * @returns The serialized value.
     * @throws {UnableToSerializeSerdeError} When serialization fails.
     */
    serialize<TValue>(value: TValue): TSerializedValue;
};
