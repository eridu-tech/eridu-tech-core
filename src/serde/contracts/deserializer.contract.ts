/**
 * @module Serde
 */

// oxlint-disable-next-line @typescript-eslint/no-unused-vars
import { UnableToDeserializeSerdeError } from "@/serde/contracts/serde.errors.js";

/**
 * Converts serialized data back into runtime values.
 *
 * @typeParam TSerializedValue - The serialized input format.
 *
 * IMPORT_PATH: `"eridu-tech/serde/contracts"`
 * @group Contracts
 */
export type IDeserializer<TSerializedValue = unknown> = {
    /**
     * Deserializes a serialized value.
     *
     * @typeParam TValue - The deserialized value type.
     * @param serializedValue - The serialized value.
     * @returns The deserialized value.
     * @throws {UnableToDeserializeSerdeError} When deserialization fails.
     */
    deserialize<TValue>(serializedValue: TSerializedValue): TValue;
};
