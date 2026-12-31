import {
    // oxlint-disable-next-line @typescript-eslint/no-unused-vars
    UnableToSerializeSerdeError,
} from "@/serde/contracts/_module-exports.js";

/**
 * Async serialization of runtime values into strings or raw bytes.
 *
 * Combine with {@link IEncrypter} to serialize and encrypt in one step for convenience.
 *
 * @typeParam TSerialized - The serialized output type, either a string or raw bytes.
 */
export type ICipherSerializer<TSerialized extends string | Uint8Array = string | Uint8Array> = {
    /**
     * Serializes a value.
     *
     * @typeParam TValue - The value type being serialized.
     * @param value - The value to serialize.
     * @returns A promise that resolves to the serialized string or bytes.
     * @throws {UnableToSerializeSerdeError} When serialization fails.
     */
    serialize<TValue>(value: TValue): Promise<TSerialized>;
};
