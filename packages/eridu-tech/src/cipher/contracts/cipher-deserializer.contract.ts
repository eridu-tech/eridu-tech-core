import {
    // oxlint-disable-next-line @typescript-eslint/no-unused-vars
    UnableToDeserializeSerdeError,
} from "@/serde/contracts/_module-exports.js";

/**
 * Async deserialization of strings or raw bytes back into runtime values.
 *
 * Combine with {@link IDecrypter} to decrypt and deserialize in one step for convenience.
 *
 * @typeParam TSerialized - The serialized input type, either a string or raw bytes.
 */
export type ICipherDeserializer<TSerialized extends string | Uint8Array = string | Uint8Array> = {
    /**
     * Deserializes a serialized string or bytes back into a runtime value.
     *
     * @typeParam TValue - The deserialized value type.
     * @param serializedValue - The serialized string or bytes.
     * @returns A promise that resolves to the deserialized value.
     * @throws {UnableToDeserializeSerdeError} When deserialization fails.
     */
    deserialize<TValue>(serializedValue: TSerialized): Promise<TValue>;
};
